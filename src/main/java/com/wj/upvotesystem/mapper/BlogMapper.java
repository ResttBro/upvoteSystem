package com.wj.upvotesystem.mapper;

import com.wj.upvotesystem.model.Blog;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Param;

import java.util.Map;

/**
* @author resttbro
* @description 针对表【blog(博主表)】的数据库操作Mapper
* @createDate 2026-12-27 12:44:04
* @Entity com.wj.upvotesystem.model.Blog
*/
/**
 * @author pine
 */
public interface BlogMapper extends BaseMapper<Blog> {
    void batchUpdateThumbCount(@Param("countMap") Map<Long, Long> countMap);
}




