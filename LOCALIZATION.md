# 简体中文版本

基于英文提交 c6a74d5c035c84e7c1ab2878afa7b981cff6642a，回填人工校对稿中的 3,445 条文本。包含界面、走廊对话、房间台词、实验笔记及图表标签。终端示例代码保持原文。

中文显示采用本地嵌入的 8px / 12px 像素字体，详情见 licenses/CHINESE-FONTS.md。Canvas 支持中英文混排折行、长句完整分页和动态数值。角色内部 ID 保持英文，显示姓名使用中文。

源代码链接指向 https://github.com/DENGeuco/CyteSeeing_CNVersion。

GitHub Pages：仓库 Settings → Pages → Source 选择 GitHub Actions。main 分支的页面和脚本更新会运行原有 GitHub Pages 工作流。测试时首次打开页面，或强制刷新以更新缓存。

本地功能检查：node tests/localization.js
原有数值检查：node tests/maths.js
