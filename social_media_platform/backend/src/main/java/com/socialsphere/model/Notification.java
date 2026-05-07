package com.socialsphere.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.OffsetDateTime;

@Entity
@Table(name = "notifications")
@Data
@NoArgsConstructor
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne
    @JoinColumn(name = "from_user_id")
    private User fromUser;

    @Column(nullable = false, length = 30)
    private String type;

    @Column(length = 20)
    private String status = "unread";

    @Column(name = "created_at")
    private OffsetDateTime createdAt;
}
