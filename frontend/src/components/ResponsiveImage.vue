<template>
  <div class="responsive-image-container" :class="{ 'rounded': rounded }">
    <img
      v-if="!usePicture"
      :src="computedSrc"
      :srcset="computedSrcset"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="loading"
      :decoding="decoding"
      :class="imageClass"
      @error="handleError"
      @load="isLoading = false"
    >
    <picture v-else>
      <!-- WebP格式支持 -->
      <source
        v-if="webpSrc"
        :srcset="webpSrcset"
        type="image/webp"
      >
      <!-- 原始格式 -->
      <source
        :srcset="computedSrcset"
        :type="imageType"
      >
      <!-- 回退图片 -->
      <img
        :src="fallbackSrc"
        :alt="alt"
        :width="width"
        :height="height"
        :loading="loading"
        :decoding="decoding"
        :class="imageClass"
        @error="handleError"
        @load="isLoading = false"
      >
    </picture>
    <!-- 加载状态 -->
    <div v-if="showLoader && isLoading" class="image-loader">
      <div class="loader-spinner"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';

// Props
const props = defineProps({
  // 基础图片URL
  src: {
    type: String,
    required: true
  },
  // 替代文本
  alt: {
    type: String,
    default: ''
  },
  // 图片宽度
  width: {
    type: [Number, String],
    default: 300
  },
  // 图片高度
  height: {
    type: [Number, String],
    default: 400
  },
  // 是否使用picture标签（支持多种格式）
  usePicture: {
    type: Boolean,
    default: false
  },
  // WebP格式图片URL（仅当usePicture为true时有效）
  webpSrc: {
    type: String,
    default: ''
  },
  // 图片类型（仅当usePicture为true时有效）
  imageType: {
    type: String,
    default: 'image/jpeg'
  },
  // 是否显示加载指示器
  showLoader: {
    type: Boolean,
    default: true
  },
  // 加载状态
  loading: {
    type: String,
    default: 'lazy'
  },
  // 解码方式
  decoding: {
    type: String,
    default: 'async'
  },
  // 是否圆角
  rounded: {
    type: Boolean,
    default: false
  },
  // 图片类名
  imageClass: {
    type: String,
    default: ''
  },
  // 备用图片
  fallbackSrc: {
    type: String,
    default: '/book-covers/book1.jpg'
  }
});

// 状态
const isLoading = ref(true);

// 计算属性：生成不同尺寸的图片URL
const computedSrc = computed(() => {
  return props.src;
});

// 计算属性：生成srcset，支持不同设备像素比
const computedSrcset = computed(() => {
  // 简化处理，只使用原始图片URL，避免生成不存在的文件
  return `${props.src} ${props.width}w`;
});

// 计算属性：生成WebP格式的srcset
const webpSrcset = computed(() => {
  if (!props.webpSrc) return '';
  
  const baseSrc = props.webpSrc;
  const baseUrl = baseSrc.replace('.webp', '');
  
  return `${baseUrl}_small.webp 600w, ${baseUrl}_medium.webp 1200w, ${baseUrl}_large.webp 2400w`;
});

// 处理图片加载错误
const handleError = (event) => {
  event.target.src = props.fallbackSrc;
};
</script>

<style scoped>
.responsive-image-container {
  position: relative;
  display: inline-block;
  overflow: hidden;
}

.responsive-image-container.rounded {
  border-radius: 8px;
}

img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: opacity 0.3s ease;
}

/* 加载状态 */
.image-loader {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(245, 247, 250, 0.8);
  z-index: 1;
}

.loader-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #409eff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
