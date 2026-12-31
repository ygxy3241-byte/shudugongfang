# <img src="src/logo.svg" width="42" height="42" alt=""> 数独

**[数独 1.0.7](https://github.com/ygxy3241-byte/shudugongfang/releases/tag/v1.0.7)**　[安卓安装包](https://github.com/ygxy3241-byte/shudugongfang/releases/download/v1.0.7/Sudoku-1.0.7.apk)　[离线网页](https://github.com/ygxy3241-byte/shudugongfang/releases/download/v1.0.7/Sudoku-1.0.7.html)　[增量更新](https://github.com/ygxy3241-byte/shudugongfang/releases/download/v1.0.7/Sudoku-1.0.7-update.html)　[Windows 测试版说明](windows/README.md)

安卓支持 Android 8.0 及以上。请先从「设置 → 本地数据与备份」导出进度。使用同一签名的 1.0.3 至 1.0.6 用户可直接覆盖更新，无需卸载。独立包名的早期测试版需要先导出存档，再在正式版导入。[历史版本](https://github.com/ygxy3241-byte/shudugongfang/releases)仍可下载。

## 1.0.7 混沌边界与进阶阅读

在手机上点「更多」或打开「练习场」，可以直接进入「混沌边界」和「进阶阅读」。两项都可离线使用，进度会随本地备份一起导出。打开参考资料时才会调用外部浏览器。

### 混沌边界

本版用一道原创 4 × 4 练习介绍双层边界和。先找出四个上下左右连通的四格宫，每行、每列、每宫都要填一次 1 至 4。单层、双层的规则也能在九格长的示意图中切换。九阶参考题可以通过「参考题和视频」打开。

- 从盘外往里加，内数加到第一道宫界，外数从同一个起点加到第二道宫界。比如内数 10、外数 16，第二段合计 6，可能是一格 6，也可能是两格 2 和 4。
- 选「填数字」后点格填数，切换到「划宫界」后点蓝色短线画界。再点红线可以撤回。可撤销、重做、检查和重置，进度与普通对局分开保存。
- 点「分步讲解」先看线索，再点「看推理」跟着做完五步。讲解单独展示推理盘，随时能回到自己的进度。

[看规则图](previews/border-rules.png)　[看划宫操作](previews/border-play.png)　[看第三步推理](previews/border-tutorial.png)

### 进阶阅读

共 28 个方向，每类 7 项。按中文名或英文名搜索，阅读「先看哪里」和「怎么推」，再答一道随堂题。答完可以看理由，复习相关的基础例题，或者打开参考资料。

| 分类 | 部分内容 |
| --- | --- |
| 链与环 | 隐性待定数组链、守护者、双值奇环、多重染色 |
| 唯一性 | 唯一矩形 Ⅴ 型和 Ⅵ 型、隐藏唯一矩形、唯一环 |
| 数组与鱼 | 烟花数组、跨区数组、孪生鱼、毛刺鱼 |
| 综合推理 | 强制网、模板叠加、多区域锁定集、飞鱼与双飞鱼 |

这些阅读项用于学习和自测，不参与自动求解或评分。原技巧库仍有 78 项技巧和 223 道教学例题。普通题库、段位、实战找链和手写候选的行为保持不变。

[查看进阶目录](previews/reading-list.png)　[查看随堂题](previews/reading-quiz.png)　[独立互动讲义](https://github.com/ygxy3241-byte/shudugongfang/releases/download/v1.0.7/Sudoku-Borders.html)　[七页 PDF](https://github.com/ygxy3241-byte/shudugongfang/releases/download/v1.0.7/Sudoku-Borders.pdf)

[1.0.6 链与环专项](https://github.com/ygxy3241-byte/shudugongfang/releases/tag/v1.0.6)　[下载《数独·链与环图解》PDF](https://github.com/ygxy3241-byte/shudugongfang/releases/download/v1.0.6/Sudoku-1.0.6-guide.pdf) 可逐页查看 16 道例题，末页提供技巧速查。

## 1.0.6 链与环专项

1. 打开「更多 → 技巧库 → 链 → 链与环辨析」。先[比较链上使用的数字](previews/chain-numbers.png)，再看[首尾位置](previews/chain-ends.png)和[闭环时的真假](previews/chain-loops.png)。点示意图就能跟盘学习。
2. 在「新游戏 → 链与环」选择技巧，点「从关键一步开始 → 提示」。候选默认不自动填满。讲解临时展示合法候选，能看每一段的理由，也可以切到反向推理。
3. 实战中点「画图 → 找链 → 按类型找」，指定链或环的类型。已在盘面上高亮 3、4 时，还可以[只用这两个数找链](previews/chain-filter.png)。已经手画几段时会从当前节点继续，点「回退到节点」可改走另一条路。只有确认后才会删候选或填数，操作可以撤销。

| 观察点 | 识别与结论 |
| --- | --- |
| 双数链与双值链 | 本项目把全链恰好出现两种数字称作双数链。双值链要求经过的每个格子都只有两个候选，整条链可以用到三种或更多数字。 |
| 同数首尾与异数首尾 | AIC Ⅰ型两端同数，查共同可见格。AIC Ⅱ型两端异数且两格互见，检查另一端的数字能否从本格排除。[例题里为什么 I5 不能填 4](previews/chain-cross.png) |
| 同格首尾 | AIC 例题 4 中，若 A5 不填 1，就会依次得到 A6 填 1、A6 不填 6、A5 填 6。A5 只能在 1 和 6 之间选择，因此排除 2。 |
| 连续环 | 绕回原候选时真假不变，沿每条弱链检查与两端都冲突的候选。 |
| 不连续环 | 绕回去时真假相反。两条弱链相接可删起点，两条强链相接可确定起点。异数断点还要看同格互斥的那一段。 |
| 其他结构 | 包括区块环、待定数组环、远程数对和三维染色。三维染色可按 7 种推理规则切换例题。 |

本版把 27 种技巧各增加 256 个关键步入口，其中一半取自十七数原题。新增的 6,912 个入口来自 1,499 道既有题的 1,958 个不同局面。同一个局面可能有多种推理方式。合并旧题后可选 31 类专项，共 14,350 个练习入口，每类至少有 128 道十七数原题。题库仍为 10,068 道，难度分和段位记录沿用旧版。

## 安卓覆盖安装与增量更新

先在「设置 → 本地数据与备份」中导出进度。已有同签名正式版或个人版时，直接打开完整的 `Sudoku-1.0.7.apk`，让系统执行更新。不要先卸载。

保留了 1.0.6、1.0.5 正式版、1.0.5 个人版或 1.0.4 个人版的原始 APK 时，还可以在浏览器中打开 `Sudoku-1.0.7-update.html`，选择下载过的旧版 APK。页面会在本机核对输入文件、合并差异并验证新版 SHA-256。点击「保存新版 APK」后，打开保存的安装包，在系统提示中确认更新。该工具无需联网，也不读游戏存档。若手机只支持静态预览、找不到旧安装包或提示文件不匹配，可直接用完整 APK。

## 拍照和相册识别

在「练习场 → 自定义题目」选择「拍照」或「相册」。图片在本机识别，校对后再录入。支持九宫格、六宫格和含笔记的截图。

[查看识别结果](previews/photo-review.png)　[点格修改](previews/photo-edit.png)　[查看重复提示](previews/photo-conflict.png)

1. 先选择棋盘大小。选图后，程序自动定位棋盘并将照片拉正。四角不准时，点「调整四角」拖动蓝点，也可以旋转照片。识别不出范围时会先打开定位界面。
2. 对照原图检查右上角的红色数字。点「原图」隐藏标注，点「红字」恢复。橙框提示可能的误读，红框提示重复数字。点提示标题可直接定位需要核对的格子。
3. 点任意格放大原图，选择数字即可修改或补录。也可以擦除或确认当前结果，改错时点撤销。键盘支持方向键、数字键、退格和 Ctrl / ⌘ + Z。
4. 点「校对完毕」回填题面，点「开始解题」再进入对局。录入页仍可点「对照原图」。取消导入会恢复原有的手动录入。照片和红色标注都不会写入游戏存档。
5. 识别程序按字形和盘面字号区分大数字与小笔记，保留原图供检查。不会依据解答自动补数字。提示「识别较稳」时题面通过了唯一解检查，仍需对照原图确认。模糊、反光、手写和格线不明显的图片可能需要手动更正。

安卓端使用系统相机和选图界面，拍照时临时授权相机写入一张应用缓存中的照片，读取后删除。支持网页的设备可使用系统选图或在自定义题目页面粘贴图片。浏览器是否直接打开相机由设备和系统决定。

## 任选段位与新增题库

进入「练习场 → 选关与闯关 → [段位晋级](previews/ranks.png)」可以任选七个段位中的一个开始。每段 51 关，段内依次通关。列表中的分数对应当前可挑战的题目，完成数只统计实际通关的关卡。

专家、极端、深渊新增 6,000 道题。进入「新游戏 → 按分数」可以按分段选题，或勾选「只看 17 数」。在达人、专家或宗师的段位页点「查看新增」可以直接进入对应的[自由选关](previews/extra.png)。除了当前题，最多保留 12 道未完成题，优先保存已有填数、笔记或绘图等进度的对局。

从 1.0.3 起，《数独工坊》更名为《数独》。此版本保留了[候选数高亮](previews/candidate-comparison.png)，[笔记键盘](previews/note-keypad.png)跟随选中的格子显示已有候选数。

直接用浏览器打开 `sudoku-workshop.html`。题库、求解器、画图工具和中文说明都内嵌在一个文件中，游戏本身无需安装、联网或注册。推荐使用近期版本的 Chrome、Edge 或 Safari。手机如只显示静态预览，可用浏览器打开在线预览，或选用能运行 JavaScript 的浏览器打开文件。

这是独立开发的 HTML 数独游戏。参考题、坐标和四种画图操作参照用户提供的截图，界面、评分和推理程序为独立实现。题库来源见文末。使用本地数据与本地成绩榜，未接入其他产品的账号、联网排行、专有题库、视频或云同步。功能调研参考了[开发者网站](https://www.zilingxing.com/)和 [App Store 公开介绍](https://apps.apple.com/cn/app/id6698894113)。

[查看手机界面](previews/mobile.png)　[查看桌面界面](previews/desktop.png)

## 跟着盘面学推理

在解题界面点「提示」，遇到高级技巧会自动进入分步讲解。点「下一步」看当前格子、候选和依据，点「上一步」回看。左右方向键也可翻步。点步数能跳到想复习的位置，「看结论」直接到最后一步。只有最后确认填数或删数才会改动盘面。整段讲解只记一次提示。

- **初学强弱链**。打开「更多 → 技巧库 → 链 → 强弱链入门」。也可以在浏览器打开本文件后，在地址末尾加 `#learn=chainmixed&example=4`。这是按用户提供的 A5、A6 局面验证的三段推理。已有对局会保留，点「上盘练习」才进入练习题。
- **核对盘面**。讲解临时显示合法候选。点任意格子，可以[检查候选来源](previews/inspect-candidates.png)。蓝色坐标对应棋盘下方的列字母和左侧的行号。命题为真表示在当前假设下这格填这个数，为假表示不填。分组节点为真，只表示组内至少有一处成立。
- **看每一段**。[强链用实线](previews/strong-link.png)，从排除一端推到另一端必须成立。弱链用虚线，从确定一端推到另一端不能成立。点「显示前段」可[对照已经走过的链](previews/chain-steps.png)。点「为什么」查看依据与术语。部分步骤有[不扣次数的练习](previews/self-check.png)。
- **核对环和分支**。[连续环](previews/closed-ring.png)会逐段说明哪些虚线能用来删数。「双向看环」可反向核对。橙色大数字是临时填数，[产生矛盾时](previews/branch-contradiction.png)会标出缺数的区域或无法再填的格子。进入另一个分支后会回到分叉前。
- **查复杂自定义题**。常规逻辑停住时，提示会先找能完整验证的两分支反证。仍然无法推进时标为「分支验证」，点「展开推演」逐层检查搜索过程。每个待验证候选最多生成 1,600 个分支节点。超过上限时会说明只能给出计算机验证结果。额外推演只用于提示，题库分数不变。
- **切回简洁说明**。关闭「设置 → 高级技巧分步讲解」即可。简洁提示、查找数对、手动画链的结论以及技巧库例题都可单独点「分步讲解」。

## 按难度选题

点盘面上方的难度，打开「新游戏」。[按难度](previews/tiers.png)可直接选档，[按分数](previews/bands.png)可从 600 分起每 100 分选题，最高一档为 2100 分及以上。勾选「只看 17 数」只会抽取有 17 个已知数的题。按难度进入极端和深渊时，仍然默认只抽十七数。

| 难度 | 分数 | 题库题数 | 特点 |
| --- | --- | ---: | --- |
| 新手练习 | 200 以下 | 142 | 不限制错误次数 |
| 简单 | 200–399 | 610 | 主要练习唯一数 |
| 中级 | 400–599 | 610 | 更密集的基础排除和区块 |
| 困难 | 600–799 | 610 | 数组、鱼形和短推理 |
| 专家 | 800–999 | 3,610 | 进阶结构与组合排除 |
| 极端 | 1000–1199 | 1,810 | 含 682 道十七数 |
| 深渊 | 1200 以上 | 2,551 | 含 755 道十七数，至少两次链式步骤或最长链超过 5 段 |

以上 9,943 道九宫格加上 125 道六宫格，共 10,068 道。专家、极端和深渊共 7,971 道，其中 3,086 道为十七数题。额外保留一题用户提供的 17 数参考题，按相同解题器重评为 956 分。17 数表示已知数的数量，难度仍由解题过程决定。

在「更多 → [难度解析](previews/rating.png)」查看已知数、算法采用的推理路径、各技巧次数、最长连接和评分明细。参考值来自本地解题器，个人选择的解题路径可能不同。看分数不影响用时或错误数。评分细节见 [评分规则](RATING.md)。

## 高级技巧与链

- 「新游戏 → [链与环](previews/specials.png)」会筛选解题路径中出现目标技巧的十七数题。[整题练习](previews/special.png)默认从 17 个已知数开始，取消「只看 17 数」可使用完整的专项题库。关键步练习会保留此前的推导结果，直接从目标结构开始。点「候选 → 开启自动候选」观察剩余候选。此时请勿点「一键补全候选」，该操作会恢复已删除的候选。
- 「更多 → [技巧扫描](previews/scan.png)」按初级、中级、高级、进阶、链分类，每项显示找到的一个有效步骤。可预览填数或删数，确认后才改变题面。没有发现时可看例题。识别使用全部合法候选和明确的删数，手写笔记可以只写一部分。
- 在「画图 → 找链」先选一个候选，或直接点「找环」。手动接回首点时，若首尾真假相同，就形成连续环。若首尾真假相反，则形成矛盾环。查看结论后可按弱链逐段查看删数依据，最后确认或取消。实线表示强链，虚线表示弱链，蓝点表示当前假设下为真，黄点表示为假。
- 「技巧库 → [链](previews/chain-list.png)」可学习双向 X / Y 链、AIC、Grouped AIC、[连续环](previews/ring-conclusion.png)、ALS、死亡绽放、单元格与区域强制链组等。每项高级、进阶和链技巧有至少 3 道练习。AIC 的第 4 题是三段强弱链入门。在「推理」里可以[反向查看连续环](previews/reverse.png)、[逐条比较分支](previews/branches.png)或逐步验证矛盾。
- 唯一矩形和 BUG 系列依赖唯一解。所有题库题目及教学局面均经过独立验证。找链和扫描有长度和搜索量限制，未找到时可尝试换起点或手动推理。局部技巧可能存在多种等价解释。

## 先试这道题

首次打开会进入 17 个已知数的参考题和填数模式，空格里没有候选数。参考题预选了蓝色的 1 和橙色的 2，只高亮盘面上已有的数字。坐标由列字母和行号组成，B7 表示第 2 列、第 7 行。

点左上角的 [A1](previews/choose-cell.png)，再点「填数」区的 5，[格内就会出现大号 5](previews/entered.png)。点「撤销」可回到初始题面。下方的「多选高亮」只用来选颜色。点「画图」进入绘图和找链工具。

要试下表中的同格、数对、候选上色、吸附和找链示例，在填数界面点「候选 → 开启自动候选」。这个操作仅对本局生效。

| 想做的事 | 操作 | 检查结果 |
| --- | --- | --- |
| 找相同数字 | 在「多选高亮」点任意多个数字，再点一次取消 | 只给已知数、已填数和当前可见的候选数上色，空白格保持空白 |
| 找同时含有 1 和 2 的格子 | 只选 1 和 2，点「同格 10」 | [同时框出 10 格](previews/both.png)，这一步只检查候选共现 |
| 判断数对 | 点「查找数对」，左右切换 | [第 7 行 B7、I7](previews/pair.png) 可删 8 个候选，左下宫 B7、C9 可删 9 个。点确认后才会删数，支持撤销 |
| 整格上色 | 「格子」选红色点 B7，再选绿色点 C9 | [两格分别上色](previews/cell.png)，可以拖涂，同色再点取消 |
| 给候选上色 | 「笔记」选 1，红色点 C9，绿色点 B7 | [只给两个小数字上色](previews/note.png) |
| 画推理箭头 | 「画线」选红色实线箭头，打开吸附，从 C9 的 1 拖到 F9 的 3 | [端点对齐候选](previews/arrow.png)，还可改用自由笔、实线、虚线、虚线箭头、椭圆、矩形 |
| 手动接链 | 「找链」保持链首为假，选 1，点 C9，再点 B7 中绿色的 1 | [黄点为假，蓝点为真，8 个绿色候选可接弱链](previews/chain.png) |
| 从弱链出发 | 「重新选点」后点「链首为假」切换为真，再点「自动找链」 | [在初始题可找到矛盾环](previews/weak-loop.png)，E2 的 3 可以排除 |

逐项检查时，用「清屏」清除图层，用「清空」取消多选高亮。两者互相独立。已经修改过题目时，可在练习场打开参考题，然后从「更多」里选「重新开始本题」。重开会重置当前题目的进度。

## 填数与辅助

- 既可以先点格子再选数字，也可以先选数字再点空格。开启「快捷输入」可连续填入同一个数。填数界面的「笔记」会改动候选，画图界面的「笔记」只上色。画图后，手机点「返回填数」，桌面点「填数」。
- 关闭「快捷输入」并开启「笔记」后，选中有候选数的格子，填数键盘只亮起格内已有的数字。例如，格内写有 1、2、3 时，点亮着的 2 可以删去它，点灰色的 5 可以补上合法的 5。选中没有笔记的格子时，键盘恢复普通显示。
- 「候选」可以切换自动和手写，一键补全或清空。多选高亮不会补写候选，「同格」只统计盘面上已经显示的候选。提示与找链依据合法候选和明确删数，漏写的数字仍参与判断。
- 新开局、重开本题和进入下一题默认不标候选。继续旧局会保留手写笔记和这一局的候选模式。要让以后的新题都自动显示候选，可以打开「设置 → 新题自动标记候选数」。
- 在新开的参考题中选中 1 和 2。[没有笔记时](previews/no-notes.png)只亮 5 个大数字，「同格」为 0。[只写了部分笔记时](previews/handwritten.png)，B7 写了 1、2，I7 写了 2、6，高亮只给这 4 个候选中的 1 和两个 2 上色，「同格」只框出 B7。切到画图仍保留手写笔记范围。
- 找链支持强弱链、区块和 ALS。手动选点时最多枚举四格近锁定集，自动搜索时最多三格。自动续链尊重手选前缀和筛选条件，搜索长度和步数有限。未找到短链时可换起点。点击节点可以回退，成链后可切换工具继续画图。
- 手机点左上角，桌面点「练习场」。每日 6 题。简单至困难各 500 关，专家 3,500 关，极端 1,750 关，深渊 2,500 关，7 个段位各 51 题，另有 100 道六宫格关卡。共 78 项技巧、223 个教学例题。
- 自定义题目支持点格录入、粘贴 81 位或 36 位字符串，0 或英文句点表示空格。拍照或上传图片后可以调整棋盘四角再识别，适合清晰的印刷题。请检查识别结果，尤其是阴影、手写数字和带批注的照片。图片只在本机处理。

## 进度、分享和备份

自动保存使用当前浏览器的本地存储。在线预览和离线文件通常使用各自的存储空间，隐私模式、清理数据或移动文件可能影响进度。换设备前，请从「设置 → 本地数据与备份」导出 JSON，再在新设备的同一菜单恢复。恢复会替换现有进度，导入前有确认步骤。离线 HTML 本身不带个人进度。

「更多 → 分享题目」可以复制题面码或导出带标记的 PNG。题面码只含原始已知数。分享给无法访问预览页面的朋友时可以使用题面码。

## 键盘

| 按键 | 操作 |
| --- | --- |
| 方向键、1–9、退格键 | 选格、输入、擦除 |
| Shift + 数字 | 切换对应的多选高亮 |
| D、N、Q、H | 画图与填数切换、笔记、快捷输入、提示 |
| Ctrl 或 ⌘ + Z | 撤销，加 Shift 可重做 |
| 空格、Esc | 暂停或继续、退出当前操作 |

## 构建与检查

图片识别和取图定位在 `src/reader.js`，校对交互和题面检查在 `src/photo.js`，系统相机与相册在 `android/MainActivity.java`。

运行成品无需编程环境。修改源码后，在项目根目录执行 `node build.js`，会同时生成 `sudoku-workshop.html` 和 `public/index.html`。构建仅用 Node.js 内置模块。开发时可用 `python3 -m http.server 3000 --bind 127.0.0.1 --directory public`。

`src/core.js` 处理棋盘和唯一解验证，`src/logic.js`、`src/advanced.js` 和 `src/chain.js` 处理推理。`src/rating.js` 负责计分、还原关键步和读取本地推理记录。`src/study.js`、`src/practice.js` 负责教学与选题。`src/coach.js` 按当前候选和证明生成分步讲义，`src/tutor.js` 负责实战、例题和逐格查看。`src/bank.json`、`src/extra.json` 和 `src/examples.json` 包含已验证的题目和教学局面。需要更新内置推理记录时，运行 `node test/cache.js` 后重新构建。若更改了技巧优先级或分数权重，先重新检查题目分档。

下面的检查在 Linux、Node.js 24、Python 3、Playwright 和系统 Chromium 上执行。前 3 项只用 Node.js 或 Python，浏览器测试使用 `/usr/bin/chromium`，请先在测试环境提供 Playwright 和中文字体。先跑截图测试，再跑识别测试。

```sh
STRESS=1 node test/engine.js
node test/links.js
node test/rating.js
node test/trails.js
node test/extra.js
node test/scan.js
node test/patterns.js
node test/chain-packs.js
SCAN=1 BANK=1 node test/coach.js
node test/guide-deep.js
python3 test/independent.py
mkdir -p scratch/screens
node test/guide-ui.js 320 360 390 430 768 844 1440
node test/guide-compat.js
node test/chain-ui.js 390 320 1366
node test/lesson-ui.js
node test/entry.js
node test/ranks.js
node test/new-game.js
node test/tiers.js 390 1440 320
node test/special-ui.js
node test/draw.js
node test/highlights.js
node test/flows.js 390
node test/flows.js 1440
node test/advanced.js
node test/analysis.js
node test/screens.js
node test/inspect.js
node test/ocr.js
node test/photo.js
node test/photo-layout.js
node test/download.js
```

`test/independent.py` 用独立的精确覆盖算法交叉验证题库及示例。浏览器测试检查触屏和鼠标、绘图吸附、数对及删数、强弱链、备份恢复、识图、导出和离线操作。截图是浏览器实测结果，计时会因设备和操作速度有所差异。


## 资料与题源

- 双层边界和参考 cyboogie 的 [Double-Stuffed Crust 11](https://sudoku.coach/zh-cn/s/JUCo) 和[双层题讲解](https://www.bilibili.com/video/BV1RxSLz5Ev3/)。本项目单独设计了四阶练习。
- 进阶阅读参考[中文数独教程](https://github.com/kyoyama-kazusa/Sudoku/tree/main/docs/tutorial)、[HoDoKu](https://hodoku.sourceforge.net/en/techniques.php) 和 [SudokuWiki](https://www.sudokuwiki.org/)。[每项阅读的参考链接](src/reading.json)保存在对应的 `url` 字段中。

- 新版链和染色讲解还参考 [HoDoKu 的染色规则](https://hodoku.sourceforge.net/en/tech_col.php)、[SudokuWiki 的 AIC](https://www.sudokuwiki.org/Alternating_Inference_Chains) 和 [3D Medusa](https://www.sudokuwiki.org/3D_Medusa)。同一条链可以按数字种类、格内候选数目和端点关系同时归入多类。

- 技巧规则参考 [HoDoKu](https://hodoku.sourceforge.net/en/techniques.php) 的[鱼形](https://hodoku.sourceforge.net/en/tech_fishfs.php)、[链与环](https://hodoku.sourceforge.net/en/tech_chains.php)、[ALS](https://hodoku.sourceforge.net/en/tech_als.php)、[唯一矩形](https://hodoku.sourceforge.net/en/tech_ur.php)和[融合待定数组](https://hodoku.sourceforge.net/en/tech_misc.php)，以及 [SudokuWiki 的 Almost Locked Pair](https://www.sudokuwiki.org/Almost_Locked_Pair)、[Cell Forcing Chains](https://www.sudokuwiki.org/Cell_Forcing_Chains)、[Sukaku Explainer 的规则说明](https://github.com/SudokuMonster/SukakuExplainer/tree/master/diuf/sudoku/solver/rules)和用户提供的技巧截图。中文解释和识别程序由本项目编写。
- 第三方题库：专家、极端和深渊中的 3,086 道十七数题及额外参考题来自 Gordon Royle 的 17-clue collection，署名 Gordon Royle 与 The University of Western Australia，采用 [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/)。其他题目包含本地生成题和 Sudoku Exchange 的公共领域题。见[完整来源与许可](THIRD_PARTY_NOTICES.md)。

## 免费开源与安卓构建

原创代码采用 [MIT 许可证](LICENSE)，允许免费使用、修改和商用，分发时请保留版权和许可声明。第三方题面数据沿用各自授权，不能将整个应用的所有数据统称为 MIT。

在 Linux 下准备 Node.js 20、JDK 17、Python 3、OpenSSL、zip 和 Android SDK。设置 ANDROID_HOME，安装 platforms;android-35 和 build-tools;35.0.0 后运行 `bash android/build.sh`。输出 Sudoku.apk，支持 Android 8.0 及以上版本。第一次构建会在 scratch/sdk 下生成签名文件 workshop.p12 和密码文件 pass，请私下备份，切勿提交。不同签名无法直接覆盖安装，请先导出进度。

本地运行 `TEST_APK=1 bash android/build.sh` 可构建独立测试版 `Sudoku-Workshop-Test.apk`。测试包名为 `cn.sudoku.workshop.offline.test`，不会覆盖原版存档。GitHub Actions 会生成网页和临时签名的测试 APK；不同云构建的签名可能不同，升级前请先导出进度。这不是正式签名升级包。网页版可将 public 目录部署到静态托管服务。

### 维护新版专项和增量文件

- `src/borders.js` 保存四阶题面、宫界和五步推理。`node test/borders.js` 穷举 576 个拉丁方和 117 种连通分宫，找到 13,872 个符合行、列、宫条件的组合，其中只有一个符合所有边界提示。
- `src/reading.json` 保存进阶阅读、题目、解析、来源和对应的基础例题。保留已有的题目编号，答题进度按编号保存。`test/borders-ui.js` 检查分步讲解、划界、答题、存档及常规对局的状态。

- `src/patterns.js` 查找满足指定端点、数字范围或闭环条件的证明。图中的候选节点可以是单个候选或一组候选。限制手画路径时，每一步都需要在当前候选图中成立。
- `src/chain-ui.js` 负责对照图和找链选项。`src/chain-drills.json` 的每个条目记录难度编号、题目下标和推理步序。构建时在原专项列表之后追加。已收录的题目和原例题序号保持不变。
- 可以依次运行 `node test/chain-curate.js`、`node test/chain-select.js` 和 `node test/chain-expand.js`，在 `scratch/chain-exercises/` 中生成样本和候选索引。人工确认后合并 `pools.json` 和 `extended.json`，再运行 `node test/patterns.js` 复核证明、`node build.js` 构建、`node test/chain-packs.js` 回放新旧专项。
- 已有正式签名时，构建前可把 `SUDOKU_SIGNING_DIR` 指向存有 `workshop.p12` 和 `pass` 的私有目录，使用绝对路径。未提供签名文件时，显式指定的目录会使构建失败，以避免生成无法覆盖的版本。测试 APK 始终使用独立签名。任何对外分享的文件都不应包含签名密钥和密码。
- 增量页面的构建工具另外使用 `pako@1.0.11` 和 `hash.js@1.1.7`，可在独立构建环境中安装这两个 Node 依赖。成品内嵌所需的浏览器代码和许可文本，无需用户安装任何依赖。把下列路径换成同一个应用的实际新旧签名 APK。源安装包的文件名应包含版本号。增量页只接受构建时提供的文件及校验值。

```sh
node android/make-update.js Sudoku.apk Sudoku-1.0.7-update.html ../Sudoku-1.0.6.apk ../Sudoku-1.0.5.apk ../Sudoku-1.0.5-personal.apk ../Sudoku-1.0.4-personal.apk
node test/update.js Sudoku-1.0.7-update.html Sudoku.apk ../Sudoku-1.0.6.apk ../Sudoku-1.0.5.apk ../Sudoku-1.0.5-personal.apk ../Sudoku-1.0.4-personal.apk
node test/upgrade.js Sudoku.apk ../Sudoku-1.0.6.apk ../Sudoku-1.0.5.apk ../Sudoku-1.0.5-personal.apk ../Sudoku-1.0.4-personal.apk ../Sudoku-1.0.3.apk
node test/borders.js
APK_HTML=android/assets/index.html node test/borders-ui.js 390 320 1366
APK_HTML=android/assets/index.html node test/chain-ui.js 390 320 1366
APK_HTML=android/assets/index.html node test/lesson-ui.js
```

`test/update.js` 在断网的浏览器中比较重建 APK 与原始签名 APK 的全部字节。`test/upgrade.js` 用同一浏览器存储环境依次加载新旧 APK 内的页面，验证本地进度、填数、笔记、绘图、撤销和备份恢复。发布前仍应在安卓设备上验证系统安装流程。
