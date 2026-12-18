# LessonDemos 课堂界面规范

适用于 **Chatbot Lab / ELIZA Explained** 和 **AI Systems Lab** 的任务板、任务页、My Choices! 及单文件课堂版。学生看到的文字使用英文。

## 课程标题

以这张 **ELIZA Explained** 原版页头为定稿样张。两个 Lab 共用 [lab-heading.css](shared/lab-heading.css)。调整活动、卡片或导航时，直接复用其中的类；课程名称和副标题由页面提供。

![原版 ELIZA Explained：紫色 Chatbot、青绿色 Lab、白色描边和双层投影；说明和标签依次居中排列。](shared/eliza-heading-reference.png)

| 层级 | 实现 | 排版 |
| --- | --- | --- |
| 课程名称 | `.lab-title` | 居中，系统无衬线体，字重 900，字号 `clamp(2.7rem, 7.5vw, 4.75rem)`，行高 1.08，字距 −0.045em。主色 `#4D32B6`，2px 白描边，先画描边再填字。白影偏移 3×4px，深色影偏移 6×8px，两层均为硬边。 |
| 标题中的 Lab | `.lab-title-accent` | 青绿色 `#109D8F`，与前面的字共用同一字重、描边和阴影。 |
| 一行副标题 | `.lab-subtitle` | 与主标题相距 10px，1rem，字重 550，行高 1.55，灰紫色 `#625978`。AI Systems Lab 统一使用 *Build an AI system to solve everyday problems.*，其中 *everyday problems* 使用 `.lab-subtitle-accent` 的深青色 `#087E69`，让小字号易读。 |
| 主导航 | 页面现有导航 | 顺序固定为「课程名称 → 副标题 → 主导航标签 → 当前活动」。AI Systems Lab 的两个标签是 **Request board** 和 **My Choices!**，进行中和完成页也从顶部返回任务板。 |

打开 My Choices! 标签时，父页面提供课程标题。单独打开或导出 My Choices! 时，由活动页使用同一组标题类显示一次。游戏里的提问和组件名称使用各自的内容字号。

## 任务、选择与完成态

- **选卡**每步给三张同类图卡，让学生根据需求区分选项。模型卡直接展示实例和一句用途说明，选对后可展开工作原理。点、轻触或拖入都能放卡。选错时，卡片留在原位，给一句与当前任务有关的提示。选对时沿用原卡的图、字和外框，在旁边显示勾号与 **Correct!**。学生自己进入下一步，第五张放好后也先看到反馈，再查看完整系统。
- **任务板海报**居中展示系统名、以 *Build an AI system to…* 开头的任务、Input → Output 示例和按钮。任务与完成页共用示例组件，选卡时保留人物需求。完成前后共用底色、悬停色和布局。完成时边框变为金色 `#A36C09`，左上角奖章向左倾斜 14°，桌面宽 46px，窄屏宽 36px。读屏名称包含 *Completed*。完成页的大号庆祝奖章位于主内容上方。
- **拼好的系统**按 Objective、Input、AI model、Output、Environment and context 排列。每个组件一张独立的静态卡，同一卡内依次放名称、图示、所选内容。奶油底、淡紫边、12px 卡间距；随宽度换行，末行居中。保存的 PNG 也分成五张卡。
- **结果和操作**用具体动作说明系统给出了什么。影片推荐要区分 Mina 喜欢的电影和系统建议的电影，显示用于比较的共同标签。下载系统卡用一个居中的主按钮，重玩和进入 My Choices! 的入口在下一行对齐。

## 改动后的检查

在仓库根目录运行以下浏览器回归测试。它在断网模式下比较两个 Lab 的实际渲染样式，并检查手机及桌面的页头、返回入口、完成态卡片尺寸和五组件分组。开发环境需要 Node.js、Playwright 和 Chromium；可用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定已有的浏览器。

```sh
node --test ai-systems-lab/tests/ui-style.test.cjs
```

单文件版从当前活动页生成，共享 CSS 和本地图片都会内嵌。交付给教师的 HTML 可以直接双击打开。

```sh
node ai-systems-lab/export-choices.mjs "/path/to/my-choices-doodle-offline.html"
```
