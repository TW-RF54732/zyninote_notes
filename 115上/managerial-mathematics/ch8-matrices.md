---
title: 第八章 矩陣與向量
summary: 矩陣的定義、大小與元素、相等與子矩陣；矩陣加法、純量乘法、零矩陣與運算性質；轉置與對稱矩陣（社群網路、相似度矩陣）；向量、ℝⁿ、矩陣是欄向量的集合，以及向量加法與純量乘法的幾何意義
order: 8
tags: [課本]
---

## 名詞表 {#glossary}

| 中文 | English | 描述 |
|---|---|---|
| 矩陣 | Matrix | 數字排成的矩形陣列 |
| 元素 | Entry | 第 $i$ 列第 $j$ 欄的數 $a_{ij}$ |
| 列 / 欄 | Row / Column | 橫的是列、直的是欄 |
| 方陣 | Square Matrix | 列數 = 欄數 |
| 零矩陣 | Zero Matrix | 元素全為 0，記作 $O$ |
| 轉置 | Transpose | 列與欄互換，記作 $A^T$ |
| 對稱矩陣 | Symmetric Matrix | $A^T = A$ |
| 向量 | Vector | 只有一欄（或一列）的矩陣；本課程的向量指**欄向量** |
| 分量 | Component | 向量中的每個數 |

## 本章地圖 {#ch8-map}

原始講義：[[_pdf/1-1矩陣與向量_HTE.pdf|線代 1-1 矩陣與向量]]。

```mermaid
graph LR
  A[矩陣定義<br/>大小、元素] --> B[加法、純量乘法]
  B --> C[運算性質]
  A --> D[轉置、對稱矩陣]
  A --> E[向量 ℝⁿ]
  E --> F[矩陣 = 欄向量的集合]
  E --> G[幾何意義]
```

## 矩陣 {#matrix}

$m$ 列 $n$ 欄的矩陣稱為 $m \times n$ 矩陣，所有 $m \times n$ 矩陣的集合記作 $M_{m\times n}$：

$$
A = \begin{bmatrix} a_{11} & a_{12} & \cdots & a_{1n}\\ a_{21} & a_{22} & \cdots & a_{2n}\\ \vdots & & & \vdots\\ a_{m1} & a_{m2} & \cdots & a_{mn} \end{bmatrix}
$$

- $a_{ij}$：第 $i$ 列、第 $j$ 欄的元素（先列後欄）。
- 方陣：$m = n$。
- **相等**：兩矩陣大小相同且每個對應元素都相等。
- **子矩陣**：刪去某些列或欄後剩下的矩陣。

例：$A = \begin{bmatrix} 1 & 2 & 3\\ 4 & 5 & 6 \end{bmatrix}$ 是 $2 \times 3$ 矩陣，$a_{23} = 6$；刪去第 2 欄得子矩陣 $\begin{bmatrix} 1 & 3\\ 4 & 6 \end{bmatrix}$。

## 矩陣加法與純量乘法 {#matrix-operations}

同大小的矩陣才能相加，對應元素相加；純量乘法是每個元素都乘上該數：

$$
(A + B)_{ij} = a_{ij} + b_{ij},\qquad (cA)_{ij} = c\,a_{ij},\qquad A - B = A + (-1)B
$$

### 練習：矩陣運算 {#ex-matrix-ops .fold}

$A = \begin{bmatrix} 1 & 2\\ 3 & 4 \end{bmatrix}$、$B = \begin{bmatrix} 2 & 1\\ 0 & 5 \end{bmatrix}$，求 $A + B$、$A - B$、$2A$、$3B - A$。

#### 解答 {#ex-matrix-ops-solution .fold}

$$
A + B = \begin{bmatrix} 3 & 3\\ 3 & 9 \end{bmatrix},\quad A - B = \begin{bmatrix} -1 & 1\\ 3 & -1 \end{bmatrix},\quad 2A = \begin{bmatrix} 2 & 4\\ 6 & 8 \end{bmatrix},\quad 3B - A = \begin{bmatrix} 5 & 1\\ -3 & 11 \end{bmatrix}
$$

## 運算性質 {#matrix-properties}

$A, B, C \in M_{m\times n}$，$s, t$ 為純量：

| 性質 | 式子 |
|---|---|
| 交換律 | $A + B = B + A$ |
| 結合律 | $(A + B) + C = A + (B + C)$ |
| 零矩陣 | $A + O = A$ |
| 加法反元素 | $A + (-A) = O$ |
| 純量分配律 | $s(A + B) = sA + sB$、$(s + t)A = sA + tA$ |
| 純量結合律 | $(st)A = s(tA)$ |

這些性質和實數運算一樣，所以矩陣可以像代數一樣運算。

## 轉置 {#transpose}

把列變成欄：$(A^T)_{ij} = a_{ji}$。$m \times n$ 矩陣轉置後是 $n \times m$。

$$
A = \begin{bmatrix} 1 & 2 & 3\\ 4 & 5 & 6 \end{bmatrix} \;\Rightarrow\; A^T = \begin{bmatrix} 1 & 4\\ 2 & 5\\ 3 & 6 \end{bmatrix}
$$

性質：$(A^T)^T = A$、$(A + B)^T = A^T + B^T$、$(sA)^T = sA^T$。

## 對稱矩陣 {#symmetric}

$A^T = A$ 的方陣稱為**對稱矩陣**：以主對角線為鏡子，$a_{ij} = a_{ji}$。

$$
\begin{bmatrix} 2 & 3 & 1\\ 3 & 5 & 4\\ 1 & 4 & 6 \end{bmatrix} \text{ 對稱},\qquad \begin{bmatrix} 1 & 2\\ 3 & 4 \end{bmatrix} \text{ 不對稱}\ (a_{12} = 2 \ne 3 = a_{21})
$$

應用：關係是**雙向**時，矩陣就是對稱的。

| 應用 | 矩陣 | 為什麼對稱 |
|---|---|---|
| 社群網路（3 人） | $M = \begin{bmatrix} 0 & 1 & 1\\ 1 & 0 & 1\\ 1 & 1 & 0 \end{bmatrix}$，$m_{ij} = 1$ 表示 $i$、$j$ 是朋友 | 朋友關係是互相的 |
| 顧客相似度 | $S = \begin{bmatrix} 1 & 0.8 & 0.3\\ 0.8 & 1 & 0.45\\ 0.3 & 0.45 & 1 \end{bmatrix}$ | A 和 B 的相似度 = B 和 A 的相似度；對角線是自己和自己，為 1 |

## 向量 {#vectors}

只有一欄的矩陣是**欄向量**，只有一列的是**列向量**。本課程說「向量」都指欄向量：

$$
\mathbf{u} = \begin{bmatrix} u_1\\ u_2\\ \vdots\\ u_n \end{bmatrix} \in \mathbb{R}^n
$$

$\mathbb{R}^n$ 是所有 $n$ 個分量的向量的集合。向量加法、純量乘法、零向量的規則都和矩陣相同。

**矩陣是欄向量的集合**：$A = [\mathbf{a}_1\ \mathbf{a}_2\ \cdots\ \mathbf{a}_n]$，$\mathbf{a}_j$ 是 $A$ 的第 $j$ 欄。這個觀點是 [[ch9-linear-combination#matrix-vector-product|矩陣向量乘積]] 的基礎。

## 向量的幾何意義 {#vector-geometry}

$\mathbb{R}^2$ 的向量 $(a, b)$ 是從原點指向點 $(a, b)$ 的箭頭：

- **加法**：平行四邊形法則。$\mathbf{u} + \mathbf{v}$ 是以 $\mathbf{u}$、$\mathbf{v}$ 為兩邊的平行四邊形對角線；也可以把 $\mathbf{v}$ 接在 $\mathbf{u}$ 的尾端（頭尾相接）。
- **純量乘法**：$c\mathbf{u}$ 方向不變、長度變 $|c|$ 倍；$c \lt 0$ 時方向相反。
