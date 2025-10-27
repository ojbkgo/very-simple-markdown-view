#!/bin/bash

# 设置变量
K8S_DIR="./k8s"

# 检查kubectl是否安装
if ! command -v kubectl &> /dev/null; then
    echo "Error: kubectl is not installed"
    exit 1
fi

# 应用Kubernetes配置
echo "Deploying to Kubernetes..."
kubectl apply -k $K8S_DIR

# 检查部署状态
echo "Checking deployment status..."
kubectl rollout status deployment/markdown-view-markdown-view

echo "Deployment completed!"
echo "Access your application at: http://docs.meeya.club"
