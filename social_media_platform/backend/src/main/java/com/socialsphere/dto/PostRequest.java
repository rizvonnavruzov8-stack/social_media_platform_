package com.socialsphere.dto;

import lombok.Data;

@Data
public class PostRequest {
    private String content;
    private String imageUrl;
    private Long parentPostId;
}
