---
title: 第六章 進階整數規劃練習
summary: Reliance 作業員指派（最大產量加不良率 ≤ 4% 的比例限制）、Tech 軟體學校三天連續課程排程（每日師資上限、使週末時數最少）、Omniair 航線班次的最大流量模型
order: 6.5
tags: [習題]
---

原始題目：[[_pdf/W8 進階整數規劃練習題(S).pdf|W8 進階整數規劃練習題]]。

## Reliance 作業員指派 {#ex-reliance}

4 個工作中心 A～D、5 位作業員，每人每日平均產量與不良品數：

| 作業員 | 產量 A | B | C | D | 不良 A | B | C | D |
|---|---|---|---|---|---|---|---|---|
| 1 | 18 | 20 | 21 | 17 | 0.3 | 0.9 | 0.6 | 0.4 |
| 2 | 19 | 15 | 22 | 18 | 0.8 | 0.5 | 1.1 | 0.7 |
| 3 | 20 | 20 | 17 | 19 | 1.1 | 1.3 | 0.6 | 0.8 |
| 4 | 24 | 21 | 16 | 23 | 1.2 | 0.8 | 0.6 | 0.9 |
| 5 | 22 | 19 | 21 | 21 | 1.0 | 0.9 | 1.0 | 1.0 |

每個工作中心最多一人、每人最多一個中心；使總產量最大，且不良品率不超過 4%。

### 解答 {#ex-reliance-solution .fold}

$x_{ij} = 1$ 表示作業員 $i$ 指派到中心 $j$，$p_{ij}$、$d_{ij}$ 為產量與不良數：

$$
\begin{aligned}
\max\ Z &= \sum_i\sum_j p_{ij}x_{ij}\\
\text{s.t.}\quad \sum_j x_{ij} &\le 1 \quad(\text{每位作業員})\\
\sum_i x_{ij} &\le 1 \quad(\text{每個中心})\\
\sum_i\sum_j d_{ij}x_{ij} &\le 0.04\sum_i\sum_j p_{ij}x_{ij} \quad(\text{不良率} \le 4\%)\\
x_{ij} &\in \{0, 1\}
\end{aligned}
$$

比例限制和 [[ch2-lp-models#blending|混合問題]] 一樣，移項成 $\sum (d_{ij} - 0.04p_{ij})x_{ij} \le 0$ 就是線性的。

| 情況 | 指派 | 產量 | 不良品 | 不良率 |
|---|---|---|---|---|
| 不管品質 | 1→B、2→C、4→D、5→A | 87 | 3.9 | 4.48%（超標） |
| 不良率 ≤ 4% | 1→C、3→D、4→B、5→A | **83** | 3.2 | 3.86% |

加入品質限制後產量少 4，作業員 2 不被指派。

## Tech 軟體學校訓練排程 {#ex-tech-schedule}

8 家公司的課程都要連續 3 天，開始日必須在最早與最晚開始日之間，學校每天師資 20 小時：

| 公司 | 第 1 天 | 第 2 天 | 第 3 天 | 最早開始 | 最晚開始 |
|---|---|---|---|---|---|
| A | 4 | 6 | 3 | 1 | 4 |
| B | 3 | 2 | 5 | 1 | 3 |
| C | 7 | 1 | 1 | 2 | 5 |
| D | 1 | 3 | 6 | 2 | 5 |
| E | 8 | 5 | 2 | 3 | 5 |
| F | 5 | 5 | 5 | 1 | 5 |
| G | 6 | 3 | 3 | 3 | 5 |
| H | 4 | 6 | 6 | 3 | 4 |

(a) 建立可行時間表。(b) 使週末（第 6、7 天）訓練時數最少。

### 解答 {#ex-tech-schedule-solution .fold}

$y_{cs} = 1$ 表示公司 $c$ 在第 $s$ 天開始（只為允許的 $s$ 建變數）。公司 $c$ 在第 $s$ 天開始時，第 $d$ 天需要的時數 $h_c(d - s + 1)$（$d = s, s+1, s+2$）：

$$
\begin{aligned}
\sum_{s} y_{cs} &= 1 \quad(\text{每家公司恰開課一次})\\
\sum_{c}\sum_{s:\ s \le d \le s+2} h_c(d - s + 1)\,y_{cs} &\le 20 \quad(d = 1, \dots, 7)\\
y_{cs} &\in \{0, 1\}
\end{aligned}
$$

(a) 只要滿足限制式即可（目標可設為 0）。(b) 目標改成 min 第 6、7 天的時數總和。

一組最佳排程（週末 14 小時）：

| 公司 | A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|---|
| 開始日 | 1 | 1 | 2 | 4 | 4 | 1 | 5 | 3 |

每日時數：12、20、18、16、20、11、3，都不超過 20。

## Omniair 航線班次 {#ex-omniair}

Omniair 可飛 Los Angeles 到 Chicago 之間的多條航線（經 Salt Lake City、Phoenix、Denver、Dallas、Kansas City、St. Louis 等），圖上每條航線標出每天最多班次。求每天 LA 到 Chicago 最多能排幾班，以及各航線的班次。

### 解答 {#ex-omniair-solution .fold}

這是 [[ch6-network#max-flow|最大流量問題]]：班次 = 流量、每日最多班次 = 容量、LA = Source、Chicago = Sink。$x_{ij}$ = 由城市 $i$ 飛往 $j$ 的班次：

$$
\begin{aligned}
\max\ F\quad\text{s.t.}\quad \sum_j x_{\text{LA},j} &= F\\
\sum_i x_{i,\text{Chicago}} &= F\\
\text{每個中轉城市：} \sum_i x_{ik} &= \sum_j x_{kj}\\
0 \le x_{ij} &\le u_{ij}
\end{aligned}
$$

依講義的圖填入容量 $u_{ij}$ 後用 Solver 求解。
