package com.wj.upvotesystem.service.impl;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.wj.upvotesystem.constant.UserConstant;
import com.wj.upvotesystem.model.User;
import com.wj.upvotesystem.service.UserService;
import com.wj.upvotesystem.mapper.UserMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;

/**
 * @author resttbro
 * @description 针对表【user(用户表)】的数据库操作Service实现
 * @createDate 2026-12-27 12:44:04
 */
@Service
public class UserServiceImpl extends ServiceImpl<UserMapper, User> implements UserService {
    @Override
    public User getLoginUser(HttpServletRequest request) {
        return (User) request.getSession().getAttribute(UserConstant.LOGIN_USER);
    }

}




