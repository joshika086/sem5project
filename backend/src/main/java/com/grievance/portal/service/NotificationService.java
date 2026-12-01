package com.grievance.portal.service;

import com.grievance.portal.dto.NotificationDto;
import com.grievance.portal.entity.Complaint;
import com.grievance.portal.entity.Notification;
import com.grievance.portal.entity.User;
import com.grievance.portal.exception.ResourceNotFoundException;
import com.grievance.portal.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void notifyUser(User user, Complaint complaint, String title, String description) {
        if (user == null) {
            return;
        }
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setComplaint(complaint);
        notification.setTitle(title);
        notification.setDescription(description);
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    public List<NotificationDto> getMyNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(n -> new NotificationDto(
                        n.getId(),
                        n.getComplaint() != null ? n.getComplaint().getId() : null,
                        n.getComplaint() != null ? n.getComplaint().getComplaintCode() : null,
                        n.getTitle(),
                        n.getDescription(),
                        n.isRead(),
                        n.getCreatedAt()
                ))
                .toList();
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markAsRead(Long userId, Long notificationId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        n.setRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        list.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(list);
    }
}
