---
title: 第十章 線性方程組
summary: 方程組的係數矩陣與增廣矩陣、解的三種情形；等價方程組與三種基本列運算；領導元素、列梯形 REF 與簡化列梯形 RREF、樞軸與樞軸欄；基本變數與自由變數、從 RREF 寫出通解與參數向量形式、判斷無解
order: 10
tags: [課本]
---

## 名詞表 {#glossary}

| 中文 | English | 描述 |
|---|---|---|
| 係數矩陣 | Coefficient Matrix | 方程組變數係數構成的矩陣 $A$ |
| 增廣矩陣 | Augmented Matrix | $[A \mid \mathbf{b}]$，係數加上右側常數 |
| 相容 / 不相容 | Consistent / Inconsistent | 有解 / 無解 |
| 等價方程組 | Equivalent Systems | 解集合完全相同的方程組 |
| 基本列運算 | Elementary Row Operations | 交換、倍乘、倍加三種不改變解的列運算 |
| 領導元素 | Leading Entry | 每個非零列最左邊的非零數 |
| 列梯形 | Row Echelon Form (REF) | 階梯狀、領導元素往右下走 |
| 簡化列梯形 | Reduced Row Echelon Form (RREF) | 領導元素為 1、樞軸欄其他位置為 0 |
| 樞軸 / 樞軸欄 | Pivot / Pivot Column | RREF 中領導元素的位置 / 所在的欄 |
| 基本變數 / 自由變數 | Basic / Free Variable | 對應樞軸欄 / 非樞軸欄的變數 |

## 本章地圖 {#ch10-map}

原始講義：[[_pdf/1-3(S)_HTE.pdf|線代 1-3 線性方程組]]。

```mermaid
graph LR
  A[方程組] --> B["增廣矩陣 [A | b]"]
  B --> C[基本列運算]
  C --> D[REF]
  D --> E[RREF]
  E --> F{看最後一欄}
  F -- "有 [0 … 0 | d≠0]" --> G[無解]
  F -- 沒有自由變數 --> H[唯一解]
  F -- 有自由變數 --> I[無限多解<br/>寫成通解]
```

## 方程組與矩陣 {#system-matrix}

$$
\begin{cases} x_1 + 3x_2 = 5\\ 2x_1 + 4x_2 = 8 \end{cases}
\quad\Longleftrightarrow\quad
A = \begin{bmatrix} 1 & 3\\ 2 & 4 \end{bmatrix},\ \ [A \mid \mathbf{b}] = \left[\begin{array}{cc|c} 1 & 3 & 5\\ 2 & 4 & 8 \end{array}\right]
$$

方程組的**解**是一個向量 $\mathbf{x}$，使每條方程式都成立，也就是 $A\mathbf{x} = \mathbf{b}$（見 [[ch9-linear-combination#matrix-vector-product|矩陣向量乘積]]）。

## 解的三種情形 {#solution-cases}

| 情形 | 例子 | 幾何（兩變數） |
|---|---|---|
| 唯一解 | $x + y = 2,\ x - y = 0$ | 兩直線交於一點 |
| 無限多解 | $x + y = 2,\ 2x + 2y = 4$ | 兩直線重合 |
| 無解（不相容） | $x + y = 2,\ 2x + 2y = 5$ | 兩直線平行 |

線性方程組的解只有這三種：不可能剛好 2 個解。

## 等價方程組 {#equivalent-systems}

解集合相同的方程組稱為**等價**。

- $3x_1 + x_2 = 10,\ x_1 - 3x_2 = 0$ 與 $x_1 = 3,\ x_2 = 1$ 等價：解都是 $(3, 1)$。
- $3x_1 + x_2 = 10$ 與 $3x_1 + x_2 = 10,\ 6x_1 + 2x_2 = 20$：第二式只是第一式乘 2，解集合是直線 $(3, 1) + t(-1, 3)$，而不是只有 $(3, 1)$，所以和上面的方程組不等價。

解方程組的策略：一步步換成**等價但更簡單**的方程組，直到答案可以直接讀出來。

## 基本列運算 {#row-operations}

| 運算 | 寫法 | 為什麼不改變解 |
|---|---|---|
| 交換 Interchange | $R_i \leftrightarrow R_j$ | 只是方程式的順序不同 |
| 倍乘 Scaling | $cR_i \rightarrow R_i$（$c \ne 0$） | 方程式兩邊同乘非零數 |
| 倍加 Row Addition | $R_i + cR_j \rightarrow R_i$ | 原解滿足兩式，也滿足相加後的式子；而且可以減回去 |

每種運算都可以反向操作，所以前後的方程組**等價**。

例：$x + y = 5,\ 2x + 3y = 11$

$$
\left[\begin{array}{cc|c} 1 & 1 & 5\\ 2 & 3 & 11 \end{array}\right]
\xrightarrow{R_2 - 2R_1}
\left[\begin{array}{cc|c} 1 & 1 & 5\\ 0 & 1 & 1 \end{array}\right]
\xrightarrow{R_1 - R_2}
\left[\begin{array}{cc|c} 1 & 0 & 4\\ 0 & 1 & 1 \end{array}\right]
\;\Rightarrow\; x = 4,\ y = 1
$$

## 列梯形 REF {#ref}

矩陣是**列梯形**（REF），當：

1. 全零列都在最下面。
2. 每個非零列的領導元素，都在上一列領導元素的**右邊**。
3. 領導元素下方全部是 0。

$$
\begin{bmatrix} 1 & 2 & 1 & 4\\ 0 & 3 & 5 & 6\\ 0 & 0 & 2 & 7 \end{bmatrix}\ \text{是 REF}
\qquad
\begin{bmatrix} 1 & 2 & 3\\ 0 & 0 & 1\\ 0 & 4 & 5 \end{bmatrix}\ \text{不是（第 3 列領導元素在第 2 列的左邊）}
$$

**樞軸**：領導元素的位置；**樞軸欄**：樞軸所在的欄。例如 $\begin{bmatrix} 1 & 2 & 0 & 3\\ 0 & 1 & 4 & 5\\ 0 & 0 & 0 & 2 \end{bmatrix}$ 的樞軸欄是第 1、2、4 欄。

## 簡化列梯形 RREF {#rref}

REF 再加兩個條件就是**簡化列梯形**（RREF）：

4. 每個領導元素都是 **1**。
5. 領導元素所在的欄，其他位置全部是 **0**（上方也要消掉）。

$$
\begin{bmatrix} 1 & 0 & 2 & 3\\ 0 & 1 & -1 & 4\\ 0 & 0 & 0 & 0 \end{bmatrix}\ \text{是 RREF}
$$

每個矩陣的 RREF **唯一**（REF 不唯一）。REF 化成 RREF：先把樞軸除成 1，再由下往上消掉樞軸上方：

$$
\begin{bmatrix} 1 & 2 & 0\\ 0 & 3 & 6\\ 0 & 0 & 5 \end{bmatrix}
\xrightarrow{\frac{1}{3}R_2,\ \frac{1}{5}R_3}
\begin{bmatrix} 1 & 2 & 0\\ 0 & 1 & 2\\ 0 & 0 & 1 \end{bmatrix}
\xrightarrow{R_2 - 2R_3}
\begin{bmatrix} 1 & 2 & 0\\ 0 & 1 & 0\\ 0 & 0 & 1 \end{bmatrix}
\xrightarrow{R_1 - 2R_2}
I_3
$$

完整的消去步驟見 [[ch11-gaussian|第十一章 高斯消去法]]。

## 基本變數與自由變數 {#basic-free}

增廣矩陣化成 RREF 後：

- **基本變數**：對應係數部分樞軸欄的變數，由方程式決定。
- **自由變數**：其他變數，可以任意取值（參數）。

$$
\left[\begin{array}{cccc|c} 1 & 0 & 2 & 0 & 3\\ 0 & 1 & -1 & 0 & 2\\ 0 & 0 & 0 & 1 & 5 \end{array}\right]
\;\Rightarrow\; x_1, x_2, x_4 \text{ 基本},\ x_3 \text{ 自由}
$$

$x_1 = 3 - 2x_3$、$x_2 = 2 + x_3$、$x_4 = 5$，$x_3$ 任意。

## 通解 {#general-solution}

有自由變數就有無限多解。把基本變數用自由變數表示，再寫成**參數向量形式**：

$$
\left[\begin{array}{ccccc|c} 1 & -3 & 0 & 2 & 0 & 7\\ 0 & 0 & 1 & 6 & 0 & 9\\ 0 & 0 & 0 & 0 & 1 & 2\\ 0 & 0 & 0 & 0 & 0 & 0 \end{array}\right]
$$

樞軸欄 1、3、5 → $x_1, x_3, x_5$ 基本；$x_2, x_4$ 自由：

$$
\begin{aligned}
x_1 &= 7 + 3x_2 - 2x_4,\quad x_3 = 9 - 6x_4,\quad x_5 = 2\\[4pt]
\mathbf{x} &= \begin{bmatrix} 7\\ 0\\ 9\\ 0\\ 2 \end{bmatrix} + x_2\begin{bmatrix} 3\\ 1\\ 0\\ 0\\ 0 \end{bmatrix} + x_4\begin{bmatrix} -2\\ 0\\ -6\\ 1\\ 0 \end{bmatrix}
\end{aligned}
$$

取 $x_2 = -2$、$x_4 = 1$ 得一個**特解** $(-1, -2, 3, 1, 2)$。

### 練習：寫出通解 {#ex-general-solution .fold}

增廣矩陣的 RREF 為
$\left[\begin{array}{ccccc|c} 0 & 1 & -3 & 0 & 2 & 4\\ 0 & 0 & 0 & 1 & -1 & 5\\ 0 & 0 & 0 & 0 & 0 & 0 \end{array}\right]$，寫出通解。

#### 解答 {#ex-general-solution-answer .fold}

樞軸欄 2、4 → $x_2, x_4$ 基本；$x_1, x_3, x_5$ 自由（$x_1$ 那一欄全是 0，也是自由變數）：

$$
x_2 = 4 + 3x_3 - 2x_5,\quad x_4 = 5 + x_5
$$

$$
\mathbf{x} = \begin{bmatrix} 0\\ 4\\ 0\\ 5\\ 0 \end{bmatrix} + x_1\begin{bmatrix} 1\\ 0\\ 0\\ 0\\ 0 \end{bmatrix} + x_3\begin{bmatrix} 0\\ 3\\ 1\\ 0\\ 0 \end{bmatrix} + x_5\begin{bmatrix} 0\\ -2\\ 0\\ 1\\ 1 \end{bmatrix}
$$

## 判斷無解 {#inconsistent}

RREF 中出現

$$
[\,0\ \ 0\ \cdots\ 0 \mid d\,],\quad d \ne 0
$$

這一列代表 $0 = d$，不可能成立，方程組**無解**。例：

$$
\left[\begin{array}{ccc|c} 1 & 0 & -3 & 5\\ 0 & 1 & 2 & 4\\ 0 & 0 & 0 & 1 \end{array}\right]\ \Rightarrow\ 0 = 1,\ \text{無解}
$$

判斷流程：先看有沒有 $[0 \cdots 0 \mid d \ne 0]$ → 有就無解；沒有的話，有自由變數 → 無限多解，沒有 → 唯一解。用秩表示的版本見 [[ch11-gaussian#consistency|相容性定理]]。
