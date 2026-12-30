package com.wj.upvotesystem;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@MapperScan("com.wj.upvotesystem.mapper")  // 添加这一行
@SpringBootApplication
public class UpvoteSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(UpvoteSystemApplication.class, args);
    }

}
