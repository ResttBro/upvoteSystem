package com.wj.upvotesystem.service;

import com.wj.upvotesystem.constant.UserConstant;
import com.wj.upvotesystem.model.User;
import com.baomidou.mybatisplus.extension.service.IService;
import jakarta.servlet.http.HttpServletRequest;

/**
* @author resttbro
* @description 针对表【user(用户表)】的数据库操作Service
* @createDate 2026-12-27 12:44:04
*/
public interface UserService extends IService<User> {
    User getLoginUser(HttpServletRequest request);

}
