# 外部精灵素材预留目录 (sprites)

当前版本默认使用 `src/game/proceduralArt.ts` 在本地离线实时生成高清像素/矢量角色精灵，零外部依赖。
如需替换为自定义 PNG / 图集资源，可将图片放置在此目录，并在 `WorldScene.ts` 的 `preload()` 中加载对应 key。
