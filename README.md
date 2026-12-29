# 星光冒险学园 (Starlight Quest RPG)

面向小学生的**多用户离线 2D 角色扮演学习游戏（RPG）**，基于 React + TypeScript + Vite + Phaser 3 + Capacitor 构建，支持手机和平板电脑横屏/竖屏自适应，全量资源本地打包，无需联网或后端服务器即可运行。

## 核心特性

1. **多用户独立双存档（随时切换，数据完全隔离）**
   - **玩家 A（二年级英语 · 男孩向冒险风）**：《像素骑士寻宝记 · 恐龙岛探险》，参考 **2026 深圳沪教牛津版小学二年级英语**，覆盖日常高频词汇、五官与动作短语、基础句型问答，并集成离线 Web Speech API 单词/句子跟读。
   - **玩家 B（五年级数学 · 女孩向奇幻治愈风）**：《星辰魔法学院 · 精灵秘境》，参考 **2026 深圳北师大版小学五年级数学上册**，内置上册全部 7 大核心单元（小数除法、轴对称与平移、倍数与因数、多边形的面积、分数的意义、组合图形的面积、可能性）。
2. **数据驱动 RPG 玩法闭环**
   - 自由移动探索地图、与教学 NPC 对话学习知识微课堂、答题挑战小怪与解谜开宝箱。
   - 支持 **单选题 (`choice`)、填空输入 (`input`)、连线配对 (`match`)** 三种互动题型。
   - **错题本与间隔复习机制**：答错的题目自动加入当前用户的专属错题本，并在地图中央动态生成「复习小怪 / 魔法试炼」，连续答对即可标记为已掌握。
3. **手机/平板触控与横竖屏自适应**
   - 左下角虚拟摇杆 + 右下角大号交互/答题按钮，同时兼容键盘 `WASD / 方向键 + 空格/回车`。
   - 内置 Web Audio API 合成的轻快音效（点击、脚步、答对/答错、开宝箱、升级）及静音开关。
   - 使用代码实时生成像素/矢量图块与角色精灵，并预留 `public/assets/sprites/` 与 `public/assets/maps/` 方便后续替换外部美术资源。

---

## 目录结构

```text
.
├── .github/workflows/
│   └── build-android.yml               # GitHub Actions 自动构建 Debug APK
├── android/                            # Capacitor 生成的原生 Android 工程
├── public/assets/
│   ├── maps/                           # 预留外部地图素材目录
│   └── sprites/                        # 预留外部角色/怪物精灵图目录
├── src/
│   ├── components/
│   │   ├── DialogueModal.tsx           # NPC 对话与微课堂讲解弹窗
│   │   ├── GameHUD.tsx                 # 顶部状态栏（等级/XP/金币/错题/切换玩家）
│   │   ├── InventoryModal.tsx          # 背包装备与课程单元图鉴
│   │   ├── MistakeBookModal.tsx        # 专属错题本与间隔复习入口
│   │   ├── ProfileSelectScreen.tsx     # 启动首页（双用户存档切换）
│   │   ├── QuizModal.tsx               # 互动答题战斗与开宝箱弹窗
│   │   └── VirtualControls.tsx         # 触控虚拟摇杆 + 交互大按钮
│   ├── data/curricula/
│   │   ├── index.ts                    # 课程注册表
│   │   ├── playerA_grade2_english.json # 二年级英语课程与地图 JSON
│   │   └── playerB_grade5_math.json    # 五年级数学课程与地图 JSON
│   ├── game/
│   │   ├── PhaserGame.tsx              # React 与 Phaser 3 响应式桥接容器
│   │   ├── WorldScene.ts               # Phaser 3 核心 RPG 探索场景
│   │   └── proceduralArt.ts            # 代码生成高清像素/矢量图块与精灵
│   ├── services/
│   │   ├── audio.ts                    # Web Audio API 合成音效服务
│   │   ├── storage.ts                  # LocalStorage + IndexedDB 离线双写存档
│   │   └── tts.ts                      # Web Speech API 离线语音朗读
│   ├── types/game.ts                   # 游戏与课程核心类型定义
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── capacitor.config.ts
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 本地运行与构建

### 1. 安装依赖与本地开发预览

```bash
npm install
npm run dev
```

打开浏览器访问终端输出的地址即可在电脑或手机模拟器中体验。

### 2. 生产构建与同步 Android 工程

```bash
npm run build
npx cap sync android
```

---

## 如何新增课程 JSON 关卡

所有课程内容与游戏引擎完全解耦，存储在 `src/data/curricula/` 下：
- `playerA_grade2_english.json`（二年级英语世界）
- `playerB_grade5_math.json`（五年级数学世界）

### 扩展新单元或新题目步骤

1. 在对应 JSON 的 `units` 数组中添加新的单元对象（包含 `id`、`order`、`title`、`subtitle`、`summary`、`keyFormulasOrWords`）。
2. 在 `questions` 数组中添加题目对象：
   - **选择题 (`"type": "choice"`)**：填写 `options` 数组和 `correctIndex`（从 0 开始）。
   - **输入题 (`"type": "input"`)**：填写 `acceptableAnswers` 数组（忽略大小写和前后空格）及 `placeholder`。
   - **配对题 (`"type": "match"`)**：填写 `pairs` 数组（每项包含 `left` 和 `right`）。
   - 若需要离线语音朗读，添加 `"speechText"` 和 `"speechLang"`（`"en-US"` 或 `"zh-CN"`）。
3. 将新题目 `id` 绑定到对应 `npcs`、`chests` 或 `monsters` 的 `questionIds`（或 `questionId`）中，即可自动在地图上生效。
4. 如需为新学期增加全新地图，只需修改 `map.layout` 二维数组（`0` 草地、`1` 水域边界、`2` 道路、`3` 树木/障碍、`4` 花草装饰、`5` 桥梁/广场）并配置对应 NPC/宝箱/怪物坐标即可。

---

## 从 GitHub Actions 下载安装离线 APK

本项目已配置 `.github/workflows/build-android.yml`，无需在本地安装 Android Studio 即可云端自动打包 APK：

1. 将代码推送到 GitHub 仓库的 `main` 分支（或在 GitHub 仓库 **Actions** 页面手动点击 **Run workflow**）。
2. 等待 **Build Offline Android APK** 工作流执行完成（自动运行 `npm ci`、`npm run build`、`npx cap sync android` 与 `./gradlew assembleDebug`）。
3. 点击本次运行记录底部的 **Artifacts**，下载 **`starlight-quest-rpg-debug-apk`** 压缩包。
4. 解压得到 `app-debug.apk`，通过微信/数据线传到 Android 手机或平板，开启「允许安装来自此来源的应用」即可直接离线安装使用。
