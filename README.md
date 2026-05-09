# 扫码点餐小程序

个人开发者可上线的微信小程序扫码点餐系统。

## 功能概览

| 用户端 | 管理端 |
|--------|--------|
| 扫码自动识别桌号 | 实时订单监听（数据库 watch） |
| 分类菜单浏览 | 确认 / 拒绝 / 完成订单 |
| 购物车 + 备注 | 菜品增删改 / 图片上传 |
| 微信收款码付款 | 桌位管理 + 生成小程序码 |
| 实时订单状态 | 今日数据统计 |

---

## 技术栈

- 微信小程序（原生 WXML / WXSS / JS）
- 微信云开发（CloudBase）
  - 文档数据库（实时监听）
  - 云存储（菜品图片 / 收款码）
  - 云函数（获取 openid / 生成小程序码）

---

## 快速开始

### 1. 准备工作

1. 注册微信小程序账号（个人开发者即可）
2. 开通云开发环境：[微信开发者工具] → 云开发 → 新建环境
3. 记录你的 **AppID** 和 **云开发环境 ID**

### 2. 配置项目

修改以下两处：

```js
// app.js 第 9 行
ENV_ID: 'YOUR_ENV_ID'   // 替换为你的云开发环境ID

// project.config.json 第 7 行
"appid": "YOUR_APPID"   // 替换为你的AppID
```

### 3. 创建数据库集合

在云开发控制台 → 数据库，创建以下集合并设置权限：

| 集合名 | 权限 |
|--------|------|
| `dishes` | 所有人可读，仅管理员可写 |
| `tables` | 所有人可读，仅管理员可写 |
| `orders` | 仅创建者可读写 → 改为"自定义安全规则" |
| `admins` | 仅管理员 |

orders 集合安全规则（允许所有登录用户写，允许管理员读全部）：
```json
{
  "read": "auth != null",
  "write": "auth != null"
}
```

### 4. 部署云函数

在微信开发者工具中，右键每个云函数目录 → **上传并部署（云端安装依赖）**：

- `cloudfunctions/getOpenid` — 获取用户 openid
- `cloudfunctions/generateQRCode` — 生成桌位小程序码
- `cloudfunctions/initDB` — **一键初始化示例数据**（运行一次即可）

> generateQRCode 需要在云开发控制台开启 **openapi** 权限：
> 设置 → 其他设置 → 开放接口服务 → 开启

> initDB 运行一次后，数据库会自动写入 17 道示例菜品和 6 张桌位数据

### 5. 配置收款码

1. 打开微信 → 收付款 → 展示收款码
2. 截图保存
3. 上传到云存储，获取访问链接
4. 修改 `pages/pay/pay.js` 第 12 行：
```js
qrCodeUrl: '你的收款码图片URL'
```

### 6. 初始化管理员

首次运行后，在数据库 `admins` 集合手动插入一条记录：
```json
{
  "openid": "你老板的openid",
  "name": "老板"
}
```

> 如何获取 openid：在微信开发者工具调试器中 → 调用 `getOpenid` 云函数查看返回值

### 7. 添加初始菜品

在数据库 `dishes` 集合手动插入或通过管理端添加：
```json
{
  "name": "红烧肉",
  "price": 38,
  "category": "小炒",
  "description": "肥而不腻，入口即化",
  "imageUrl": "",
  "available": true,
  "sort": 1
}
```

---

## 目录结构

```
restaurant-mp/
├── app.js                  # 全局入口，登录&鉴权
├── app.json                # 全局配置，页面路由
├── app.wxss                # 全局样式
├── pages/
│   ├── menu/               # 顾客：菜单（扫码落地页）
│   ├── cart/               # 顾客：购物车确认
│   ├── pay/                # 顾客：收款码付款
│   ├── order/              # 顾客：订单状态
│   └── admin/
│       ├── orders/         # 管理员：实时订单
│       ├── menu/           # 管理员：菜品管理
│       ├── tables/         # 管理员：桌位&二维码
│       └── stats/          # 管理员：数据统计
├── images/                 # tabBar 图标（需自行准备 PNG，48×48）
│   ├── tab-menu.png
│   ├── tab-menu-active.png
│   ├── tab-order.png
│   └── tab-order-active.png
├── utils/
│   └── db.js               # 数据库工具函数
└── cloudfunctions/
    ├── getOpenid/          # 获取用户 openid
    ├── generateQRCode/     # 生成桌号小程序码
    └── initDB/             # 初始化示例数据
```

---

## 部署向导（推荐）

打开项目中的 **`deploy-guide.html`**（双击在浏览器中打开），按步骤完成配置，带进度条和检查清单引导。

---

## 管理端入口

管理端不在 tabBar 上暴露，进入方式：

**连续点击首页标题 5 次** → 跳转到管理员统计页

（在 app.js 的 globalData.isAdmin 判断通过后才能正常使用）

---

## 审核注意事项

- 类目选择：**工具 > 效率工具** 或 **生活服务 > 生活助手**
- 付款页面文案：使用「联系商家付款」而非「支付」
- 收款码说明：在审核材料中注明"线下人工核销收款"
- 管理端入口：隐藏在用户界面中，审核说明中提供进入方式

---

## 数据库字段说明

### dishes（菜品）
```
_id, name, price, category, description, imageUrl, available, sort
```

### tables（桌位）
```
_id, tableId, name, createTime
```

### orders（订单）
```
_id, orderNo, tableId, openid, items[], totalPrice, remark, status, createTime, updateTime
status: pending | confirmed | done | rejected
```

### admins（管理员）
```
_id, openid, name
```
