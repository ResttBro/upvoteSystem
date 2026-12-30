package com.wj.upvotesystem.service;

import com.wj.upvotesystem.model.Blog;
import com.baomidou.mybatisplus.extension.service.IService;
import com.wj.upvotesystem.model.BlogVO;
import jakarta.servlet.http.HttpServletRequest;

import java.util.List;

/**
* @author resttbro
* @description 针对表【blog(博主表)】的数据库操作Service
* @createDate 2026-12-27 12:44:04
*/
public interface BlogService extends IService<Blog> {
    BlogVO getBlogVOById(long blogId, HttpServletRequest request);
    List<BlogVO> getBlogVOList(List<Blog> blogList, HttpServletRequest request);
}
