package com.socialsphere.controller;

import com.socialsphere.dto.PostRequest;
import com.socialsphere.model.Comment;
import com.socialsphere.model.Like;
import com.socialsphere.model.Post;
import com.socialsphere.model.User;
import com.socialsphere.repository.CommentRepository;
import com.socialsphere.repository.FollowRepository;
import com.socialsphere.repository.LikeRepository;
import com.socialsphere.repository.PostRepository;
import com.socialsphere.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    @Autowired private PostRepository postRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private LikeRepository likeRepository;
    @Autowired private CommentRepository commentRepository;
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
    public ResponseEntity<List<Post>> getAllPosts() {
        return ResponseEntity.ok(postRepository.findAllByOrderByCreatedAtDesc());
    }

    @GetMapping("/feed")
    public ResponseEntity<List<Post>> getFeed(HttpServletRequest httpRequest) {
        User user = getAuthenticatedUser(httpRequest);
        if (user == null) return ResponseEntity.ok(postRepository.findAllByOrderByCreatedAtDesc());
        List<Long> followingIds = new ArrayList<>(followRepository.findFollowingIdsByUserId(user.getId()));
        followingIds.add(user.getId());
        return ResponseEntity.ok(postRepository.findFeedPosts(followingIds));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Post>> getUserPosts(@PathVariable Long userId) {
        return ResponseEntity.ok(postRepository.findByUserIdOrderByCreatedAtDesc(userId));
    }

    @PostMapping
    public ResponseEntity<?> createPost(@RequestBody PostRequest request, HttpServletRequest httpRequest) {
        User user = getAuthenticatedUser(httpRequest);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");

        Post post = new Post();
        post.setUser(user);
        post.setContent(request.getContent());
        post.setImageUrl(request.getImageUrl());
        post.setCreatedAt(OffsetDateTime.now());
        if (request.getParentPostId() != null)
            postRepository.findById(request.getParentPostId()).ifPresent(post::setParentPost);

        return ResponseEntity.ok(postRepository.save(post));
    }

    @PostMapping("/{postId}/like")
    public ResponseEntity<?> toggleLike(@PathVariable Long postId, HttpServletRequest httpRequest) {
        User user = getAuthenticatedUser(httpRequest);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");

        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) return ResponseEntity.notFound().build();

        boolean liked;
        if (likeRepository.existsByUserIdAndPostId(user.getId(), postId)) {
            likeRepository.deleteByUserIdAndPostId(user.getId(), postId);
            liked = false;
        } else {
            Like like = new Like();
            like.setUser(user);
            like.setPost(postOpt.get());
            like.setCreatedAt(OffsetDateTime.now());
            likeRepository.save(like);
            liked = true;
        }

        Map<String, Object> result = new HashMap<>();
        result.put("liked", liked);
        result.put("count", likeRepository.countByPostId(postId));
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{postId}/likes/status")
    public ResponseEntity<?> getLikeStatus(@PathVariable Long postId, HttpServletRequest httpRequest) {
        User user = getAuthenticatedUser(httpRequest);
        boolean liked = user != null && likeRepository.existsByUserIdAndPostId(user.getId(), postId);
        Map<String, Object> result = new HashMap<>();
        result.put("liked", liked);
        result.put("count", likeRepository.countByPostId(postId));
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{postId}/comments")
    public ResponseEntity<List<Comment>> getComments(@PathVariable Long postId) {
        return ResponseEntity.ok(commentRepository.findByPostIdOrderByCreatedAtAsc(postId));
    }

    @PostMapping("/{postId}/comments")
    public ResponseEntity<?> addComment(@PathVariable Long postId,
                                        @RequestBody Map<String, String> body,
                                        HttpServletRequest httpRequest) {
        User user = getAuthenticatedUser(httpRequest);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Not logged in");

        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty()) return ResponseEntity.notFound().build();

        String content = body.get("content");
        if (content == null || content.trim().isEmpty()) return ResponseEntity.badRequest().body("Comment cannot be empty");

        Comment comment = new Comment();
        comment.setPost(postOpt.get());
        comment.setUser(user);
        comment.setContent(content.trim());
        comment.setCreatedAt(OffsetDateTime.now());
        return ResponseEntity.ok(commentRepository.save(comment));
    }
}
