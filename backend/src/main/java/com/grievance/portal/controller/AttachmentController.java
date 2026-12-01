package com.grievance.portal.controller;

import com.grievance.portal.security.UserPrincipal;
import com.grievance.portal.service.ComplaintService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/attachments")
public class AttachmentController {

    private final ComplaintService complaintService;

    public AttachmentController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Resource> downloadAttachment(@AuthenticationPrincipal UserPrincipal principal,
                                                       @PathVariable Long id) {
        ComplaintService.AuthorizedAttachment auth =
                complaintService.loadAuthorizedAttachment(principal.getId(), principal.getRole(), id);

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(auth.metadata().getContentType());
        } catch (Exception ex) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + auth.metadata().getOriginalFilename().replace("\"", "") + "\"")
                .body(auth.resource());
    }
}
