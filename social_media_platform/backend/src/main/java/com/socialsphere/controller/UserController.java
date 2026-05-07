package com.socialsphere.controller;

import com.socialsphere.model.Follow;
import com.socialsphere.model.User;
import com.socialsphere.repository.FollowRepository;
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
@RequestMapping("/api/users")
public class UserController {

    @Autowired private UserRepository userRepository;
    @Autowired private FollowRepository followRepository;

    private User getAuthenticatedUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute("USER_ID") != null) {
            Long userId = (Long) session.getAttribute("USER_ID");
            return userRepository.findById(userId).orElse(null);
        }
        return null;
    }

    @GetMapping
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getUserProfile(@PathVariable Long id) {
        return userRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/stats")
    public ResponseEntity<?> getUserStats(@PathVariable Long id, HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        Map<String, Object> stats = new HashMap<>();
        stats.put("followers", followRepository.countFollowers(id));
        stats.put("following", followRepository.countFollowing(id));
        if (currentUser != null && !currentUser.getId().equals(id)) {
            Optional<Follow> existingFollow = followRepository.findByFollowerIdAndFollowingId(currentUser.getId(), id);
            stats.put("followStatus", existingFollow.map(Follow::getStatus).orElse("none"));
        } else {
            stats.put("followStatus", currentUser != null ? "self" : "none");
        }
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/{id}/followers")
    public ResponseEntity<List<User>> getFollowers(@PathVariable Long id) {
        return ResponseEntity.ok(followRepository.findFollowersByUserId(id));
    }

    @GetMapping("/{id}/following")
    public ResponseEntity<List<User>> getFollowing(@PathVariable Long id) {
        return ResponseEntity.ok(followRepository.findFollowingByUserId(id));
    }

    @PostMapping("/{id}/follow")
    public ResponseEntity<?> followUser(@PathVariable Long id, HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");
        if (currentUser.getId().equals(id)) return ResponseEntity.badRequest().body("Cannot follow yourself");

        Optional<User> targetOpt = userRepository.findById(id);
        if (targetOpt.isEmpty()) return ResponseEntity.notFound().build();

        Optional<Follow> existingFollow = followRepository.findByFollowerIdAndFollowingId(currentUser.getId(), id);
        if (existingFollow.isPresent()) {
            followRepository.deleteByFollowerAndFollowing(currentUser.getId(), id);
            Map<String, Object> res = new HashMap<>();
            res.put("action", "unfollowed");
            return ResponseEntity.ok(res);
        } else {
            Follow follow = new Follow();
            follow.setFollower(currentUser);
            follow.setFollowing(targetOpt.get());
            follow.setStatus("pending");
            follow.setCreatedAt(OffsetDateTime.now());
            followRepository.save(follow);
            // DB trigger (trg_notify_follow) automatically creates the notification
            Map<String, Object> res = new HashMap<>();
            res.put("action", "followed");
            return ResponseEntity.ok(res);
        }
    }

    @PostMapping("/{followerId}/follow/accept")
    public ResponseEntity<?> acceptFollow(@PathVariable Long followerId, HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");
        Optional<Follow> followOpt = followRepository.findByFollowerIdAndFollowingId(followerId, currentUser.getId());
        if (followOpt.isEmpty()) return ResponseEntity.notFound().build();
        Follow follow = followOpt.get();
        follow.setStatus("accepted");
        followRepository.save(follow);
        return ResponseEntity.ok("Follow accepted");
    }

    @PostMapping("/{followerId}/follow/reject")
    public ResponseEntity<?> rejectFollow(@PathVariable Long followerId, HttpServletRequest httpRequest) {
        User currentUser = getAuthenticatedUser(httpRequest);
        if (currentUser == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");
        followRepository.deleteByFollowerAndFollowing(followerId, currentUser.getId());
        return ResponseEntity.ok("Follow rejected");
    }
}
