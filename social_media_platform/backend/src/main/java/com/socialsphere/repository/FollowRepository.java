package com.socialsphere.repository;

import com.socialsphere.model.Follow;
import com.socialsphere.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface FollowRepository extends JpaRepository<Follow, Follow.FollowId> {

    Optional<Follow> findByFollowerIdAndFollowingId(Long followerId, Long followingId);

    @Query("SELECT COUNT(f) > 0 FROM Follow f WHERE f.follower.id = :followerId AND f.following.id = :followingId")
    boolean existsByFollowerAndFollowing(@Param("followerId") Long followerId, @Param("followingId") Long followingId);

    @Modifying
    @Transactional
    @Query("DELETE FROM Follow f WHERE f.follower.id = :followerId AND f.following.id = :followingId")
    void deleteByFollowerAndFollowing(@Param("followerId") Long followerId, @Param("followingId") Long followingId);

    @Query("SELECT f FROM Follow f WHERE f.follower.id = :followerId AND f.following.id = :followingId AND f.status = 'pending'")
    Optional<Follow> findPendingRequest(@Param("followerId") Long followerId, @Param("followingId") Long followingId);

    @Query("SELECT f.follower FROM Follow f WHERE f.following.id = :userId AND f.status = 'accepted'")
    List<User> findFollowersByUserId(@Param("userId") Long userId);

    @Query("SELECT f.following FROM Follow f WHERE f.follower.id = :userId AND f.status = 'accepted'")
    List<User> findFollowingByUserId(@Param("userId") Long userId);

    @Query("SELECT f.following.id FROM Follow f WHERE f.follower.id = :userId AND f.status = 'accepted'")
    List<Long> findFollowingIdsByUserId(@Param("userId") Long userId);

    @Query("SELECT COUNT(f) FROM Follow f WHERE f.following.id = :userId AND f.status = 'accepted'")
    long countFollowers(@Param("userId") Long userId);

    @Query("SELECT COUNT(f) FROM Follow f WHERE f.follower.id = :userId AND f.status = 'accepted'")
    long countFollowing(@Param("userId") Long userId);
}
