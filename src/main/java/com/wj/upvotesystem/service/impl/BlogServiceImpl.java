package com.wj.upvotesystem.service.impl;

import cn.hutool.core.bean.BeanUtil;
import cn.hutool.core.util.ObjUtil;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.wj.upvotesystem.constant.ThumbConstant;
import com.wj.upvotesystem.model.Blog;
import com.wj.upvotesystem.model.BlogVO;
import com.wj.upvotesystem.model.Thumb;
import com.wj.upvotesystem.model.User;
import com.wj.upvotesystem.service.BlogService;
import com.wj.upvotesystem.mapper.BlogMapper;
import com.wj.upvotesystem.service.ThumbService;
import com.wj.upvotesystem.service.UserService;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * @author resttbro
 * @description 针对表【blog(博主表)】的数据库操作Service实现
 * @createDate 2026-12-27 12:44:04
 */
@Service
public class BlogServiceImpl extends ServiceImpl<BlogMapper, Blog>
        implements BlogService {

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Resource
    private UserService userService;

    @Resource
    @Lazy //优化系统，在第一次被使用时才会放入spring ioc容器
    private ThumbService thumbService;

    /**
     * 前端展示 通过博客id获取博客信息
     *
     * @param blogId
     * @param request
     * @return
     */
    @Override
    public BlogVO getBlogVOById(long blogId, HttpServletRequest request) {
        Blog blog = this.getById(blogId);
        //获取博客和登录用户对象
        User loginUser = userService.getLoginUser(request);
        return this.getBlogVO(blog, loginUser);
    }

    /**
     * 通过博客和登录用户获取博客视图对象
     *
     * @param blog
     * @param loginUser
     * @return
     */
    private BlogVO getBlogVO(Blog blog, User loginUser) {
        BlogVO blogVO = new BlogVO();
        //Hutool工具快速传值  将数据库实体对象(Entity)转换为视图对象(View Object/VO) 将blog属性赋值给blogVO 忽略驼峰结构
        BeanUtil.copyProperties(blog, blogVO);

        if (loginUser == null) {
            return blogVO;
        }

        //批量查询谁点赞 点的谁
        //Thumb thumb = thumbService.lambdaQuery()
        //        .eq(Thumb::getUserid, loginUser.getId())
        //        .eq(Thumb::getBlogid, blog.getId())
        //        .one();
        ////设置该博主已被点赞
        //blogVO.setHasThumb(thumb != null);

        Boolean exist = thumbService.hasThumb(blog.getId(), loginUser.getId());
        blogVO.setHasThumb(exist);

        return blogVO;
    }

    /**
     * 获取博客列表
     *
     * @param blogList
     * @param request
     * @return
     */
    @Override
    public List<BlogVO> getBlogVOList(List<Blog> blogList, HttpServletRequest request) {

        User loginUser = userService.getLoginUser(request);
        Map<Long, Boolean> blogIdHasThumbMap = new HashMap<>();
        //if (ObjUtil.isNotEmpty(loginUser)) {
        //    Set<Long> blogIdSet = blogList.stream().map(Blog::getId).collect(Collectors.toSet());
        //    // 获取点赞
        //    List<Thumb> thumbList = thumbService.lambdaQuery()
        //            .eq(Thumb::getUserid, loginUser.getId())
        //            .in(Thumb::getBlogid, blogIdSet)
        //            .list();
        //
        //    thumbList.forEach(blogThumb -> blogIdHasThumbMap.put(blogThumb.getBlogid(), true));
        //}
        if (ObjUtil.isNotEmpty(loginUser)) {
            List<Object> blogIdList = blogList.stream().map(blog -> blog.getId().toString()).collect(Collectors.toList());
            // 获取点赞
            List<Object> thumbList = redisTemplate.opsForHash().multiGet(ThumbConstant.USER_THUMB_KEY_PREFIX + loginUser.getId(), blogIdList);
            for (int i = 0; i < thumbList.size(); i++) {
                if (thumbList.get(i) == null) {
                    continue;
                }
                blogIdHasThumbMap.put(Long.valueOf(blogIdList.get(i).toString()), true);
            }
        }

        return blogList.stream()
                .map(blog -> {
                    BlogVO blogVO = BeanUtil.copyProperties(blog, BlogVO.class);
                    blogVO.setHasThumb(blogIdHasThumbMap.get(blog.getId()));
                    return blogVO;
                })
                .toList();
    }

}




