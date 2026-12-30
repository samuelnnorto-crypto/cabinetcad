# CabinetCAD

[Edit the cabinet](https://samuelnnorto-crypto.github.io/cabinetcad/) · [Drawing sheet](samples/A-101.pdf) · [DXF](samples/A-101.dxf) · [Cut list](samples/A-101.csv) · [中文说明](#中文说明)

A 30″ wall case with 3/4″ sides has a 28 1/2″ opening. A loose shelf needs another 1/16″ on **each** side, so the cut width is **28 3/8″**. Change the stock or back thickness and see which pieces move.

[![Dimensioned cabinet and linked panel schedule](docs/preview.png)](https://samuelnnorto-crypto.github.io/cabinetcad/)

## Review a revision

1. Choose the wall cabinet, select **Explode**, then isolate **C** to see both shelves.
2. Enter `2' 7 1/2"` for width. The two loose shelves are now 29 7/8″ long.
3. Raise **Min. opening** to 12″. The available openings are 11″ each, so export pauses. Set the overall height to 39″ to restore clearance.
4. Compare the front and section, then open **Sheet A–101**. Print at 100% on 17 × 11 inch landscape paper and check the one-inch reference before measuring. The two orthographic views use 1:8 scale. The axonometric view is illustrative.

## Drawing conventions

- Integer sixteenths preserve exact dimensions. Full-height sides flank the top and bottom. The applied back is inside the specified overall depth.
- Loose shelves stop 1/4″ short at the front. Residual height is distributed across openings on the 1/16″ grid. Shelf elevations refer to undersides measured from the case bottom.
- CSV values include decimal inches and fractional labels. DXF model space is 1:1 in inches. Each physical blank is a closed polyline on **CUT**. Use **FRONT** and **SECTION** for reference. Text and notes have separate layers.
- Net panel area omits kerf and waste. Verify dimensions, edge treatments, shelf supports, joinery, wall anchors and loading independently. This is a personal coordination exercise. It does not generate CNC toolpaths.

## Verification

Serve this directory with `python -m http.server 8000 --bind 127.0.0.1` and open the local URL. Run `npm test` with Node.js 24. There is no build step. The tests cover imperial input, all 2,160 combinations in the test grid, panel intersections, clearance blocking and blank counts.

The [independent DXF check](tests/check_export.py) requires ezdxf. Run `python tests/check_export.py` to compare the supplied DXF against its CSV without using the browser engine. The default case has seven blanks and 3,248.375 square inches of net panel area.

Built with AI assistance. IBM Plex Sans and Mono are included under the licenses in [fonts](fonts/).

---

## 中文说明

[交互演示](https://samuelnnorto-crypto.github.io/cabinetcad/) · [图纸](samples/A-101.pdf) · [下料轮廓](samples/A-101.dxf) · [清单](samples/A-101.csv)

30 英寸宽的柜子两侧各用 3/4 英寸板，内宽为 28 1/2 英寸。活动层板左右各留 1/16 英寸，最终长度为 28 3/8 英寸。背板占用总深度，活动层板前沿再退让 1/4 英寸。

### 试改一次尺寸

1. 点 **Explode** 分解柜体，再选 C 查看两块层板。
2. 输入 `2' 7 1/2"` 修改总宽，层板长度更新为 29 7/8 英寸。
3. 将最小净空设为 12 英寸，原来的每格净空仅有 11 英寸，导出会暂停。总高改为 39 英寸后恢复。
4. 核对正立面与剖面。图纸纸张为 17 × 11 英寸，横向按 100% 打印，核对 1 英寸比例尺。正立面与剖面为 1:8，轴测图仅作示意。

### 文件与验证

程序以 1/16 英寸为整数单位，余量按层间分配。CSV 同时列出小数英寸和分数标注，DXF 模型空间单位为英寸，比例 1:1。CUT 图层每个闭合轮廓对应一块板，FRONT 和 SECTION 图层供参照。

使用英文部分的命令启动本地服务。运行 `npm test` 检查 2,160 种组合，安装 ezdxf 后运行 `python tests/check_export.py` 独立比对样例。此个人练习使用 AI 辅助开发，板材净面积不含锯缝和损耗。加工前需另行确认五金、连接、固定和承载条件。
