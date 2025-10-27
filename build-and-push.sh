#!/bin/bash

# 设置变量
IMAGE_NAME="registry.cn-hangzhou.aliyuncs.com/meeya/very-simple-markdown-view"
TAG="latest"

# 构建Docker镜像
echo "Building Docker image: $IMAGE_NAME:$TAG"
podman build -t $IMAGE_NAME:$TAG .

# 推送到阿里云容器镜像服务
echo "Pushing image to Aliyun Container Registry"
podman push $IMAGE_NAME:$TAG

echo "Build and push completed!"
