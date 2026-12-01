# PromptGuard Mathematical & Algorithmic Methodology

## 1. Introduction
PromptGuard addresses prompt degradation in production Large Language Model pipelines by decomposing prompt divergence into four orthogonal signals: **Semantic Drift**, **Lexical Drift**, **Structural Drift**, and **Behavioral Drift**.

---

## 2. Core Mathematical Formulations

### 2.1 Semantic Similarity & Drift
Let prompt texts $P_A$ (baseline) and $P_B$ (target) be embedded into $d$-dimensional normalized dense representation space using the transformer encoder $\mathcal{M}$:

$$\mathbf{u} = \mathcal{M}(P_A) \in \mathbb{R}^{384}, \quad \mathbf{v} = \mathcal{M}(P_B) \in \mathbb{R}^{384}$$

The cosine similarity between embeddings is given by:

$$\text{Sim}_{\text{cosine}}(P_A, P_B) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|_2 \|\mathbf{v}\|_2}$$

Because vectors are unit-normalized ($\|\mathbf{u}\|_2 = \|\mathbf{v}\|_2 = 1$):

$$\text{Sim}_{\text{cosine}}(P_A, P_B) = \mathbf{u} \cdot \mathbf{v}$$

The **Semantic Drift Score** $D_s \in [0, 100]$ is computed as:

$$D_s = \text{clamp}\left((1 - \text{Sim}_{\text{cosine}}(P_A, P_B)) \times 100, \, 0, \, 100\right)$$

---

### 2.2 Lexical Drift
Let $T_A = \text{tokens}(P_A)$ and $T_B = \text{tokens}(P_B)$ be the set of unique lowercased word tokens.

#### Jaccard Similarity & Drift
$$J(T_A, T_B) = \frac{|T_A \cap T_B|}{|T_A \cup T_B|}$$

$$D_{\text{jaccard}} = (1 - J(T_A, T_B)) \times 100$$

#### Normalized Levenshtein Edit Distance
Let $L(P_A, P_B)$ be the dynamic programming Levenshtein character distance:

$$D_{\text{edit}} = \frac{L(P_A, P_B)}{\max(|P_A|, |P_B|)} \times 100$$

#### Combined Lexical Drift Score
$$D_l = 0.60 \cdot D_{\text{jaccard}} + 0.40 \cdot D_{\text{edit}}$$

---

### 2.3 Structural Directive Drift
Structural drift evaluates rule-based and linguistic modifications in roles, tasks, constraints, length limits, and output formats.

Let $S_i$ denote detected modifications with assigned severity point weights:

| Structural Mutation | Detection Pattern / Heuristic | Assigned Points |
| :--- | :--- | :--- |
| **Role Persona Shift** | Regex: `you are an? [X]`, `act as [X]` mismatch | $+25$ points |
| **Core Task Redefinition** | Primary task verb shift (`summarize` $\to$ `audit`) | $+30$ points |
| **Output Format Shift** | JSON, Markdown, Bullets, CSV constraints added/removed | $+15$ points |
| **Length Constraint Shift** | Word/sentence boundaries altered (`100` $\to$ `200` words) | $+15$ points |
| **Tone & Style Shift** | Tone adjectives shift (`formal`, `aggressive`, `casual`) | $+10$ points |
| **Added Instructions** | New instruction sentences added | $\min(20, k_{\text{add}} \times 10)$ |
| **Removed Instructions** | Baseline instruction sentences deleted | $\min(20, k_{\text{rem}} \times 10)$ |
| **Negative Constraints** | Prohibitions added/removed (`do not`, `never`, `always`) | $\min(20, k_{\text{const}} \times 8)$ |

The structural score is clamped to $[0, 100]$:

$$D_{st} = \text{clamp}\left(\sum S_i, \, 0, \, 100\right)$$

---

### 2.4 Behavioral Drift
For a test input set $\mathcal{T} = \{t_1, t_2, \dots, t_N\}$, the model generates baseline outputs $O_A^{(i)}$ and candidate outputs $O_B^{(i)}$:

For each test output pair $(O_A, O_B)$:
1. Output Semantic Drift $D_{s}^{\text{out}} = (1 - \text{cosine}(O_A, O_B)) \times 100$
2. Length Deviation Ratio:
   $$R_{\text{len}} = \frac{|\text{len}(O_A) - \text{len}(O_B)|}{\max(\text{len}(O_A), \text{len}(O_B))}$$
3. Keyword Overlap Distance $D_{\text{kw}} = (1 - \text{Jaccard}(O_A, O_B)) \times 100$
4. Format Penalty: $+25$ if schema mismatch (e.g. JSON vs narrative)

The aggregated behavioral drift score is:

$$D_b = \frac{1}{N} \sum_{i=1}^N \left(0.50 D_{s}^{\text{out}(i)} + 0.25 (R_{\text{len}}^{(i)} \times 100) + 0.25 D_{\text{kw}}^{(i)} + \text{Penalty}^{(i)}\right)$$

---

### 2.5 Unified Overall Drift Score
The unified composite drift score $D$ integrates all four dimensions via configurable normalized weights:

$$D = w_s D_s + w_l D_l + w_{st} D_{st} + w_b D_b$$

$$\text{subject to} \quad w_s + w_l + w_{st} + w_b = 1.0, \quad w_k \ge 0$$

Default weight parameterization:
- $w_s = 0.40$ (Semantic meaning)
- $w_l = 0.25$ (Lexical surface vocabulary)
- $w_{st} = 0.15$ (Structural directives)
- $w_b = 0.20$ (Empirical model behavior)

---

## 3. Severity Classification
$$\text{Class}(D) = \begin{cases}
\text{Healthy} & 0 \le D \le 20 \\
\text{Low Drift} & 20 < D \le 40 \\
\text{Moderate Drift} & 40 < D \le 60 \\
\text{High Drift} & 60 < D \le 80 \\
\text{Critical Drift} & 80 < D \le 100
\end{cases}$$
