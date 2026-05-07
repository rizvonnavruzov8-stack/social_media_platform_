package com.socialsphere.controller;

import com.socialsphere.model.Message;
import com.socialsphere.model.User;
import com.socialsphere.repository.MessageRepository;
import com.socialsphere.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    @Autowired private MessageRepository messageRepository;
    @Autowired private UserRepository userRepository;

    private User getAuthenticatedUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute("USER_ID") != null) {
            Long userId = (Long) session.getAttribute("USER_ID");
            return userRepository.findById(userId).orElse(null);
        }
        return null;
    }

    @GetMapping("/conversations")
    public ResponseEntity<?> getConversations(HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");

        List<Long> partnerIds = messageRepository.findConversationPartnerIds(currentUser.getId());
        List<Map<String, Object>> conversations = new ArrayList<>();

        for (Long partnerId : partnerIds) {
            userRepository.findById(partnerId).ifPresent(partner -> {
                Map<String, Object> conv = new HashMap<>();
                conv.put("user", partner);
                messageRepository.findLastMessage(currentUser.getId(), partnerId).ifPresent(last -> {
                    conv.put("lastMessage", last.getContent());
                    conv.put("lastMessageTime", last.getCreatedAt());
                    conv.put("lastMessageMine", last.getSender().getId().equals(currentUser.getId()));
                });
                long unread = messageRepository.countBySenderIdAndReceiverIdAndIsReadFalse(partnerId, currentUser.getId());
                conv.put("unreadCount", unread);
                conversations.add(conv);
            });
        }

        conversations.sort((a, b) -> {
            OffsetDateTime ta = (OffsetDateTime) a.get("lastMessageTime");
            OffsetDateTime tb = (OffsetDateTime) b.get("lastMessageTime");
            if (ta == null && tb == null) return 0;
            if (ta == null) return 1;
            if (tb == null) return -1;
            return tb.compareTo(ta);
        });

        return ResponseEntity.ok(conversations);
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getConversation(@PathVariable Long userId, HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");
        messageRepository.markConversationAsRead(userId, currentUser.getId());
        return ResponseEntity.ok(messageRepository.findConversation(currentUser.getId(), userId));
    }

    @PostMapping("/{userId}")
    public ResponseEntity<?> sendMessage(@PathVariable Long userId,
                                         @RequestBody Map<String, String> body,
                                         HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");

        Optional<User> receiverOpt = userRepository.findById(userId);
        if (receiverOpt.isEmpty()) return ResponseEntity.notFound().build();

        String content = body.get("content");
        if (content == null || content.trim().isEmpty()) return ResponseEntity.badRequest().body("Message cannot be empty");

        Message message = new Message();
        message.setSender(currentUser);
        message.setReceiver(receiverOpt.get());
        message.setContent(content.trim());
        message.setIsRead(false);
        message.setCreatedAt(OffsetDateTime.now());
        return ResponseEntity.ok(messageRepository.save(message));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount(HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");
        Map<String, Long> result = new HashMap<>();
        result.put("count", messageRepository.countByReceiverIdAndIsReadFalse(currentUser.getId()));
        return ResponseEntity.ok(result);
    }
}
