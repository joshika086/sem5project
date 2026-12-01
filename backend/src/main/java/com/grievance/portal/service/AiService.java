package com.grievance.portal.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.grievance.portal.dto.*;
import com.grievance.portal.entity.Complaint;
import com.grievance.portal.entity.Department;
import com.grievance.portal.repository.ComplaintRepository;
import com.grievance.portal.repository.DepartmentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.*;

@Service
public class AiService {

    public static final String MODE_AI_LIVE = "AI_LIVE";
    public static final String MODE_RULE_BASED_FALLBACK = "RULE_BASED_FALLBACK";
    public static final String MODE_DEMONSTRATION = "DEMONSTRATION_MODE";

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "is", "are", "was", "were", "in", "on", "at", "for", "to", "of", "and", "or",
            "a", "an", "our", "my", "we", "there", "this", "that", "has", "have", "been", "from", "with", "last"
    );

    private final DepartmentRepository departmentRepository;
    private final ComplaintRepository complaintRepository;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    @Value("${app.ai.api-key:}")
    private String apiKey;

    @Value("${app.ai.api-url:https://api.openai.com/v1/chat/completions}")
    private String apiUrl;

    @Value("${app.ai.model:gpt-4o-mini}")
    private String model;

    public AiService(DepartmentRepository departmentRepository,
                     ComplaintRepository complaintRepository,
                     ObjectMapper objectMapper) {
        this.departmentRepository = departmentRepository;
        this.complaintRepository = complaintRepository;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.create();
    }

    public AiClassifyResponse classifyComplaint(AiClassifyRequest req) {
        List<Department> departments = departmentRepository.findByActiveTrueOrderByIdAsc();
        if (apiKey != null && !apiKey.isBlank()) {
            try {
                AiClassifyResponse live = callExternalAiClassifier(req, departments);
                if (live != null) {
                    return live;
                }
            } catch (Exception ignored) {
                // Fall back transparently to rule-based classification if external API fails
            }
        }
        return ruleBasedClassify(req.description(), req.location(), departments);
    }

    private AiClassifyResponse callExternalAiClassifier(AiClassifyRequest req, List<Department> departments) throws Exception {
        String deptNames = String.join(", ", departments.stream().map(Department::getName).toList());
        String systemPrompt = "You are a government grievance classification assistant. " +
                "Choose the best matching department strictly from this list: [" + deptNames + "]. " +
                "Return ONLY valid JSON with keys: departmentName, category, priority (LOW, MEDIUM, or HIGH), " +
                "suggestedTitle (under 80 chars), summary (1 concise sentence), detectedKeywords (array of 2-5 keywords from complaint), " +
                "selectionReason (1 clear sentence explaining why this department was selected), confidenceScore (integer 0-100 if known, or null).";

        String userPrompt = "Complaint description: " + req.description() +
                (req.location() != null && !req.location().isBlank() ? "\nLocation: " + req.location() : "");

        Map<String, Object> body = Map.of(
                "model", model,
                "temperature", 0.2,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                )
        );

        String responseStr = restClient.post()
                .uri(apiUrl)
                .header("Authorization", "Bearer " + apiKey.trim())
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        JsonNode root = objectMapper.readTree(responseStr);
        String content = root.path("choices").path(0).path("message").path("content").asText("");
        content = stripMarkdownFences(content);
        JsonNode parsed = objectMapper.readTree(content);

        String deptName = parsed.path("departmentName").asText("Other Departments");
        Department matchedDept = matchDepartment(deptName, departments);

        String priority = normalizePriority(parsed.path("priority").asText("MEDIUM"));
        String category = parsed.path("category").asText("General Grievance");
        String title = parsed.path("suggestedTitle").asText("Citizen Grievance Report");
        String summary = parsed.path("summary").asText(buildRuleBasedSummary(req.description()));

        List<String> keywords = new ArrayList<>();
        if (parsed.has("detectedKeywords") && parsed.get("detectedKeywords").isArray()) {
            parsed.get("detectedKeywords").forEach(k -> {
                String val = k.asText("").trim();
                if (!val.isEmpty()) keywords.add(val);
            });
        }

        String reason = parsed.path("selectionReason").asText(
                "Selected " + matchedDept.getName() + " based on the context of the complaint description.");

        Integer confidence = null;
        if (parsed.has("confidenceScore") && parsed.get("confidenceScore").isInt()) {
            int val = parsed.get("confidenceScore").asInt();
            if (val >= 0 && val <= 100) {
                confidence = val;
            }
        }

        return new AiClassifyResponse(
                matchedDept.getId(),
                matchedDept.getName(),
                category,
                priority,
                truncate(title, 180),
                truncate(summary, 480),
                keywords,
                truncate(reason, 480),
                confidence,
                MODE_AI_LIVE,
                "Live AI Classification (" + model + ")"
        );
    }

    private AiClassifyResponse ruleBasedClassify(String description, String location, List<Department> departments) {
        String text = (description + " " + (location != null ? location : "")).toLowerCase();

        String deptName = "Other Departments";
        String category = "General Public Grievance";
        String suggestedTitle = "General Civic Complaint";
        List<String> matchedKeywords = new ArrayList<>();

        List<String> waterKw = findMatches(text, "water", "drinking", "pipeline", "tap", "leak", "sewage water", "borewell", "tanker", "supply");
        List<String> elecKw = findMatches(text, "electricity", "power", "current", "outage", "transformer", "voltage", "street light", "streetlight", "wire", "pole", "meter");
        List<String> roadKw = findMatches(text, "pothole", "potholes", "road", "highway", "traffic", "signal", "bridge", "bus", "footpath", "asphalt", "transport");
        List<String> sanitKw = findMatches(text, "garbage", "trash", "waste", "drain", "drainage", "sanitation", "sweeping", "dirty", "dustbin", "foul smell", "gutter");
        List<String> healthKw = findMatches(text, "hospital", "clinic", "doctor", "medicine", "ambulance", "health", "dengue", "mosquito", "vaccine", "medical");
        List<String> eduKw = findMatches(text, "school", "teacher", "classroom", "college", "education", "scholarship", "exam", "textbook", "student");
        List<String> policeKw = findMatches(text, "police", "theft", "crime", "safety", "harassment", "patrol", "robbery", "noise", "encroachment", "security");
        List<String> muniKw = findMatches(text, "municipal", "park", "permit", "certificate", "birth", "death", "property tax", "building", "license", "stray");

        if (!waterKw.isEmpty()) {
            deptName = "Water Supply Department";
            category = "Water Supply Issue";
            suggestedTitle = containsAny(text, "leak", "pipe") ? "Water Pipeline Leakage Issue" : "Drinking Water Supply Disruption";
            matchedKeywords = waterKw;
        } else if (!elecKw.isEmpty()) {
            deptName = "Electricity Department";
            category = containsAny(text, "street light", "streetlight") ? "Street Light Fault" : "Power & Electrical Issue";
            suggestedTitle = containsAny(text, "outage", "no power", "blackout") ? "Power Outage Reported" : "Electrical Infrastructure Issue";
            matchedKeywords = elecKw;
        } else if (!roadKw.isEmpty()) {
            deptName = "Roads and Transportation Department";
            category = containsAny(text, "pothole", "damaged") ? "Road Damage" : "Traffic & Transportation Issue";
            suggestedTitle = containsAny(text, "pothole") ? "Large Potholes on Main Road" : "Road and Transport Repair Needed";
            matchedKeywords = roadKw;
        } else if (!sanitKw.isEmpty()) {
            deptName = "Sanitation Department";
            category = "Sanitation & Waste Management";
            suggestedTitle = containsAny(text, "drain", "gutter") ? "Blocked Drainage & Sanitation Issue" : "Uncollected Garbage & Waste Issue";
            matchedKeywords = sanitKw;
        } else if (!healthKw.isEmpty()) {
            deptName = "Health Department";
            category = "Public Health & Medical Services";
            suggestedTitle = "Public Health Service Grievance";
            matchedKeywords = healthKw;
        } else if (!eduKw.isEmpty()) {
            deptName = "Education Department";
            category = "Education & School Infrastructure";
            suggestedTitle = "School / Education Facility Issue";
            matchedKeywords = eduKw;
        } else if (!policeKw.isEmpty()) {
            deptName = "Police Department";
            category = "Public Safety & Law Enforcement";
            suggestedTitle = "Public Safety & Policing Request";
            matchedKeywords = policeKw;
        } else if (!muniKw.isEmpty()) {
            deptName = "Municipal Corporation";
            category = "Municipal & Civic Administration";
            suggestedTitle = "Municipal Civic Service Request";
            matchedKeywords = muniKw;
        }

        List<String> priorityKw = findMatches(text, "emergency", "urgent", "danger", "accident", "spark", "fire", "days", "week",
                "no drinking water", "contaminated", "hospital", "crime", "collapsed", "flood", "live wire");
        String priority = inferPriority(text, priorityKw);
        String summary = buildRuleBasedSummary(description);
        Department matchedDept = matchDepartment(deptName, departments);

        String reason;
        if (!matchedKeywords.isEmpty()) {
            reason = "Matched domain keywords (" + String.join(", ", matchedKeywords) + ") to "
                    + matchedDept.getName() + " under category '" + category + "'.";
            if (!priorityKw.isEmpty()) {
                reason += " Priority marked " + priority + " due to urgency indicators (" + String.join(", ", priorityKw) + ").";
            }
        } else {
            reason = "No specialized department keywords matched; routed to " + matchedDept.getName() + " for manual review.";
        }

        return new AiClassifyResponse(
                matchedDept.getId(),
                matchedDept.getName(),
                category,
                priority,
                suggestedTitle,
                summary,
                matchedKeywords,
                reason,
                null, // Confidence score omitted in rule-based fallback so fake AI scores are never shown
                MODE_RULE_BASED_FALLBACK,
                "Rule-Based Fallback Mode (No External AI Key Configured)"
        );
    }

    public List<String> getResolutionRecommendations(String departmentName, String category) {
        String key = ((departmentName != null ? departmentName : "") + " " + (category != null ? category : "")).toLowerCase();
        if (key.contains("water")) {
            return List.of(
                    "Inspect main distribution valve and pressure levels in the reported street.",
                    "Check pipeline joints for leakage or contamination and dispatch a repair crew.",
                    "Arrange temporary water tanker supply if restoration takes over 24 hours.",
                    "Confirm normal water flow with the complainant and attach repair proof."
            );
        }
        if (key.contains("electric")) {
            return List.of(
                    "Verify feeder line, transformer load, and fuse status at the local substation.",
                    "Dispatch licensed electrical technicians to isolate faults or exposed wiring.",
                    "Test voltage stability and street light operation after repair.",
                    "Record outage restoration timestamp and upload repair verification photo."
            );
        }
        if (key.contains("road") || key.contains("transport")) {
            return List.of(
                    "Conduct a site safety survey and place warning cones around severe potholes.",
                    "Schedule asphalt patching, resurfacing, or signal repair crew.",
                    "Verify drainage clearance around the damaged road segment to prevent recurrence.",
                    "Upload before/after site photos as resolution proof."
            );
        }
        if (key.contains("sanitation") || key.contains("garbage") || key.contains("drain")) {
            return List.of(
                    "Dispatch sanitation collection vehicle and street sweeping crew to the location.",
                    "Clear blocked drains/gutters and apply disinfectant or larvicide if required.",
                    "Schedule regular bin pickup in the ward to prevent overflow.",
                    "Upload cleaned site photograph before marking the grievance resolved."
            );
        }
        if (key.contains("health") || key.contains("hospital")) {
            return List.of(
                    "Coordinate with the Medical Superintendent / Chief Health Officer at the facility.",
                    "Verify duty roster, medicine stock, or sanitation standards at the reported unit.",
                    "Take corrective administrative action and issue guidance to hospital staff.",
                    "Document verified compliance details in the resolution summary."
            );
        }
        return List.of(
                "Review submitted description, location, and citizen evidence attachments.",
                "Contact the citizen if site verification or additional clarification is required.",
                "Execute corrective department action and document steps taken in remarks.",
                "Upload completion proof and enter final resolution details."
        );
    }

    private List<String> findMatches(String text, String... keywords) {
        List<String> found = new ArrayList<>();
        for (String kw : keywords) {
            if (text.contains(kw)) {
                found.add(kw);
            }
        }
        return found;
    }

    private String inferPriority(String text, List<String> priorityKw) {
        if (!priorityKw.isEmpty()) {
            return "HIGH";
        }
        if (containsAny(text, "minor", "request", "enquiry", "inquiry", "suggestion", "certificate", "park")) {
            return "LOW";
        }
        return "MEDIUM";
    }

    private String buildRuleBasedSummary(String description) {
        String cleaned = description.trim().replaceAll("\\s+", " ");
        if (cleaned.length() <= 160) {
            return cleaned;
        }
        int end = cleaned.lastIndexOf(' ', 157);
        if (end < 80) {
            end = 157;
        }
        return cleaned.substring(0, end) + "...";
    }

    public DuplicateCheckResponse detectDuplicates(Long currentUserId, boolean canViewAllIds, DuplicateCheckRequest req) {
        Set<String> incomingTokens = tokenize(req.description() + " " + (req.title() != null ? req.title() : ""));
        Set<String> incomingLocTokens = tokenize(req.location() != null ? req.location() : "");

        List<Complaint> activeComplaints = complaintRepository.findActiveComplaintsForDuplicateCheck();
        List<DuplicateCheckResponse.DuplicateMatchDto> matches = new ArrayList<>();

        for (Complaint existing : activeComplaints) {
            Set<String> existingTokens = tokenize(existing.getDescription() + " " + existing.getTitle());
            double textSim = jaccard(incomingTokens, existingTokens);

            if (req.departmentId() != null
                    && !Objects.equals(existing.getDepartment().getId(), req.departmentId())
                    && textSim < 0.55) {
                continue;
            }

            Set<String> existingLocTokens = tokenize(existing.getLocation());
            double locSim = jaccard(incomingLocTokens, existingLocTokens);

            boolean sameCitizen = existing.getCitizen().getId().equals(currentUserId);
            double combinedScore = textSim * 0.75 + locSim * 0.25;

            if (combinedScore >= 0.35 || (sameCitizen && textSim >= 0.30) || (textSim >= 0.45 && locSim >= 0.30)) {
                boolean authorizedToSeeId = sameCitizen || canViewAllIds;
                int percent = (int) Math.min(99, Math.round(combinedScore * 100));
                matches.add(new DuplicateCheckResponse.DuplicateMatchDto(
                        authorizedToSeeId ? existing.getComplaintCode() : null,
                        authorizedToSeeId ? existing.getTitle() : "Similar active grievance reported in this area",
                        existing.getDepartment().getName(),
                        existing.getLocation(),
                        existing.getStatus().name(),
                        sameCitizen,
                        Math.max(percent, 40)
                ));
            }
            if (matches.size() >= 3) {
                break;
            }
        }

        if (matches.isEmpty()) {
            return new DuplicateCheckResponse(false, "No similar active complaints detected.", List.of());
        }
        return new DuplicateCheckResponse(
                true,
                "A similar active complaint was detected. Review the details below before choosing whether to continue.",
                matches
        );
    }

    public ChatbotResponse chat(ChatbotRequest req) {
        if (apiKey != null && !apiKey.isBlank()) {
            try {
                Map<String, Object> body = Map.of(
                        "model", model,
                        "temperature", 0.3,
                        "messages", List.of(
                                Map.of("role", "system", "content",
                                        "You are Grievance Assistant for a citizen government grievance portal. Keep answers short, clear, polite, and easy for non-technical citizens to understand."),
                                Map.of("role", "user", "content", req.message())
                        )
                );
                String responseStr = restClient.post()
                        .uri(apiUrl)
                        .header("Authorization", "Bearer " + apiKey.trim())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                JsonNode root = objectMapper.readTree(responseStr);
                String reply = root.path("choices").path(0).path("message").path("content").asText("").trim();
                if (!reply.isEmpty()) {
                    return new ChatbotResponse(reply, MODE_AI_LIVE, "AI Assistant (" + model + ")");
                }
            } catch (Exception ignored) {
                // Fall back to demonstration mode
            }
        }
        return new ChatbotResponse(
                buildDemoChatReply(req.message()),
                MODE_DEMONSTRATION,
                "Demonstration Mode (Predefined responses — no external AI API key configured)"
        );
    }

    private String buildDemoChatReply(String message) {
        String q = message.toLowerCase();
        if (containsAny(q, "register", "lodge", "submit", "file", "new complaint")) {
            return "To register a complaint: Sign in to your Citizen account, click 'Lodge a Complaint', describe your issue, review the suggested department, attach an optional photo/document, and click Submit. You will receive a unique ID like GRV20260001.";
        }
        if (containsAny(q, "track", "status", "where is", "check")) {
            return "To track a complaint: Click 'Track Complaint' on the home page or dashboard, enter your Complaint ID (e.g., GRV20260001), and view the 5-step progress tracker and timestamps.";
        }
        if (containsAny(q, "department", "which", "select")) {
            return "Not sure which department to choose? Just type your problem in 'Lodge a Complaint' and click 'Analyze with AI Assistant'—it will automatically suggest the right department with detected keywords and explanation.";
        }
        if (containsAny(q, "in progress", "meaning", "mean")) {
            return "'In Progress' means an officer from the assigned department has started working on resolving your complaint.";
        }
        if (containsAny(q, "how long", "time", "days", "resolve", "resolution")) {
            return "Deadlines depend on priority: High-priority complaints target 1-2 days, Medium follows the department SLA (2-7 days), and Low adds 3 days.";
        }
        if (containsAny(q, "contact", "phone", "email", "reach")) {
            return "You can view each department's helpline email and phone number in the 'Departments' section on the home page, or check your complaint details page once an officer is assigned.";
        }
        return "I can help with: registering a complaint, tracking your Complaint ID, choosing a department, understanding complaint statuses like 'In Progress', expected resolution times, and department contact details.";
    }

    private Department matchDepartment(String deptName, List<Department> departments) {
        return departments.stream()
                .filter(d -> d.getName().equalsIgnoreCase(deptName))
                .findFirst()
                .orElseGet(() -> departments.stream()
                        .filter(d -> d.getName().equalsIgnoreCase("Other Departments"))
                        .findFirst()
                        .orElse(departments.get(0)));
    }

    private String normalizePriority(String p) {
        String upper = p.trim().toUpperCase();
        if (upper.equals("HIGH") || upper.equals("LOW") || upper.equals("MEDIUM")) {
            return upper;
        }
        return "MEDIUM";
    }

    private String stripMarkdownFences(String raw) {
        String s = raw.trim();
        if (s.startsWith("```")) {
            int firstNewline = s.indexOf('\n');
            if (firstNewline > 0) {
                s = s.substring(firstNewline + 1);
            }
            if (s.endsWith("```")) {
                s = s.substring(0, s.length() - 3);
            }
        }
        return s.trim();
    }

    private boolean containsAny(String text, String... keywords) {
        for (String kw : keywords) {
            if (text.contains(kw)) {
                return true;
            }
        }
        return false;
    }

    private Set<String> tokenize(String text) {
        Set<String> tokens = new HashSet<>();
        for (String w : text.toLowerCase().replaceAll("[^a-z0-9\\s]", " ").split("\\s+")) {
            if (w.length() > 2 && !STOP_WORDS.contains(w)) {
                tokens.add(w);
            }
        }
        return tokens;
    }

    private double jaccard(Set<String> a, Set<String> b) {
        if (a.isEmpty() || b.isEmpty()) {
            return 0.0;
        }
        Set<String> intersection = new HashSet<>(a);
        intersection.retainAll(b);
        Set<String> union = new HashSet<>(a);
        union.addAll(b);
        return (double) intersection.size() / union.size();
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }
}
