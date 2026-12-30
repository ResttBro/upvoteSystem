package com.wj.upvotesystem.controller;

import com.wj.upvotesystem.common.BaseResponse;
import com.wj.upvotesystem.common.ResultUtils;
import com.wj.upvotesystem.constant.UserConstant;
import com.wj.upvotesystem.model.User;
import com.wj.upvotesystem.service.UserService;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("user")
public class UserController {
    @Resource //依赖注入
    private UserService userService;

    /**
     * 用户登录
     * @param userId
     * @param request
     * @return
     */
    @GetMapping("/login")
    public BaseResponse<User> login(long userId, HttpServletRequest request) {
        //IService 接口提供的通用 CRUD 方法，所以在UserService内没有方法
        User user = userService.getById(userId);
        //获取Http请求对象的session会话，把user的引用存储到会话当中
        request.getSession().setAttribute(UserConstant.LOGIN_USER, user);
        return ResultUtils.success(user);
    }

    /**
     * 获取登录用户信息
     * @param request
     * @return
     */
    @GetMapping("/get/login")
    public BaseResponse<User> getLoginUser(HttpServletRequest request) {
        User loginUser = (User) request.getSession().getAttribute(UserConstant.LOGIN_USER);
        return ResultUtils.success(loginUser);
    }

}
