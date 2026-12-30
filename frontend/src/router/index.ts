import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/BlogListPage.vue'),
      children: [
        {
          // 详情以弹窗形式覆盖在列表之上，同时保留真实 URL 与浏览器前进后退
          path: 'blog/:id',
          name: 'blog-detail',
          component: () => import('@/views/BlogDetailModal.vue'),
          props: true,
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

export default router
