# Dragon Knight · 3D WebGL2 龍騎士自由飛行

基於 [`drgoldenpants/Magic-Girl`](https://github.com/drgoldenpants/Magic-Girl) 純 WebGL2 世界引擎改造的可玩 **3D 龍騎士自由飛行遊戲**。

## 線上試玩（GitHub Pages）
- **電影級高畫質版（完整 4 大世界＋原作電影切換）**：https://segwayhk628.github.io/dragon-knight-flight/
- **極速輕量版（單檔免等待，手機／弱網也能秒開）**：https://segwayhk628.github.io/dragon-knight-flight/lite.html

## 特色功能
- **程序化 3D 龍騎士與飛龍坐騎**（[`src/71_dragon_knight.js`](src/71_dragon_knight.js)）：
  - 26 節動態脊柱與甩尾、開合下顎、雙關節拍翼／俯衝收翼動畫
  - 逆光透光紅龍翼（Subsurface Scattering）、鱗片法線浮雕、銀鋼金邊鎧甲與龍槍
  - 即時 Verlet 物理金邊紅披風、雙翼翅尖氣流光帶、動態點光源 **HDR 龍息噴火**
- **4 大可自由飛行世界**（[`src/72_flight_game.js`](src/72_flight_game.js)）：
  1. `1` **夜景海港城**（摩天樓夜景、滿月、海面反射與金色底光）
  2. `2` **日落雲海**（體積雲海、夕陽丁達爾光束與雲間穿梭）
  3. `3` **粉色花海**（吉卜力風花坡貼地滑翔與地形防撞）
  4. `4` **蒸汽火車峽谷**（與移動蒸汽火車並駕齊驅掠過高架橋）
- **雙模式切換**：可隨時在「🐉 龍騎士自由飛行」與「🎬 原作電影模式（可切換龍騎士／魔女）」間自由切換。

## 操作方式
| 按鍵 / 操作 | 功能 |
| :--- | :--- |
| `W / S` 或 `↑ / ↓` | 爬升 / 俯衝加速 |
| `A / D` 或 `← / →` 或 拖曳滑鼠 | 壓彎側傾轉向 |
| `Shift` | 龍翼收攏俯衝衝刺 |
| `Space` 或 滑鼠左鍵 | 噴吐龍息火焰（可遠距點燃符文環） |
| `E` 或 滑鼠右鍵 | 強拍翼向上爬升 |
| `1` – `4` | 即時切換 4 大世界 |
| `R` / `H` / `Tab` | 重置位置 / 隱藏介面 / 切換電影模式 |

## 致謝
世界引擎與原始短片架構來自 [`drgoldenpants/Magic-Girl`](https://github.com/drgoldenpants/Magic-Girl)。
