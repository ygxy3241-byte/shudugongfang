# 数独：题目来源与许可

## Gordon Royle 的 17-clue collection · CC BY 2.5

**署名：Gordon Royle 与 The University of Western Australia（西澳大学）。**
上游亦致谢 Glenn Fowler、Kohei Noshita、Håvard Graff 等贡献者。题面集合按 [Creative Commons Attribution 2.5 Generic](https://creativecommons.org/licenses/by/2.5/) 使用；作者和大学未为本项目背书。

- 范围：`src/bank.json` 极端档（索引 5，610 题）与深渊档（索引 7，751 题）的 17 个已知数题面，以及另附的默认参考题（快照第 5294 行）。这不是对整个练习库、所有教学示例、评分或代码一概适用的许可。
- 来源：[原始集合页面](http://staffhome.ecm.uwa.edu.au/~00013890/sudokumin.php)、[固定的 MetaSudoku 数据快照](https://github.com/Quuxplusone/MetaSudoku/blob/a66aae2e67b48a3c003c45664357f3f47adb9f71/gordon-royle.txt)（49,151 行）、[该快照附带的署名与许可声明](https://github.com/Quuxplusone/MetaSudoku/blob/a66aae2e67b48a3c003c45664357f3f47adb9f71/LICENSE)。此前使用过 Tdoku 收录的题目；本版以可核对许可的 Royle 快照为准。
- 改动：从集合中选题；重复出现的等价布局可能交换带/栈、带内行或栈内列、转置棋盘、重新标记数字。项目另行验解、评分、分档、计算推理记录与练习步骤。默认参考题的题面与来源行相同。
- [逐题来源索引](data/royle-provenance.json)标注原始行号；运行 `python3 test/royle-source.py /path/to/gordon-royle.txt` 可独立核验快照及题面对照。测试版将极端档索引 486 替换为第 27906 行的等价布局，评分 1165；不改变其他题目的存档索引。
- 保留本声明及应用内「操作说明 → 技巧与题目来源」中的署名。上游 MetaSudoku 程序的 MIT 许可证不是此第三方题集的许可证；本项目未引入 MetaSudoku 的程序代码。

## Sudoku Exchange 与其他材料

[Sudoku Exchange Puzzle Bank](https://github.com/grantm/sudoku-exchange-puzzle-bank) 的上游将题库[贡献至公共领域](https://github.com/grantm/sudoku-exchange-puzzle-bank/blob/master/LICENSE.txt)。项目也包括本地生成题。算法、评分和讲解由本项目实现；教学演示中可能含基于来源题面的局部状态。技巧参考及用户提供的参考局面见 [README](README.md)。本项目原创代码按仓库 [MIT 许可证](LICENSE) 提供，不因此变更第三方资料的许可。

## 1.0.5 新增题目

新增 6,000 题位于 `src/extra.json`，每一项依次为题面、难度分和解题步骤。可在[新增题源索引](data/extra-sources.json)中按档位及同一数组下标查看来源。

- 数字索引对应上方 Gordon Royle 与 The University of Western Australia 的同一份 CC BY 2.5 快照中的原始行号，从 1 开始计。共新增 1,725 道十七数题，专家 1,649 道、极端 72 道、深渊 4 道。保留原题面，重新筛选、验解、评分和记录步骤。
- 字符串索引指向 Sudoku Exchange Puzzle Bank 的公共领域题面，格式为文件名与题号，共 4,275 道。

## 可选的离线增量更新页

`android/make-update.js` 在打包时将以下依赖和相应许可证内嵌到增量更新 HTML 中。游戏本身的 HTML 和 APK 不依赖这些库。

- [pako](https://github.com/nodeca/pako) 1.0.11 处理 DEFLATE 压缩，采用 MIT 和 zlib 许可。
- [hash.js](https://github.com/indutny/hash.js) 1.1.7 采用 MIT 许可。在 Web Crypto 不可用的本地页面中校验新旧文件的 SHA-256。构建工具只打包所需的 SHA-256 和工具模块，并调整了浏览器内的模块引用。
- [inherits](https://github.com/isaacs/inherits) 和 [minimalistic-assert](https://github.com/indutny/minimalistic-assert) 采用 ISC 许可，供上述浏览器模块使用。
