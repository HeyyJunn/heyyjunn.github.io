---
title: "[Paper] LLaVA: Visual Instruction Tuning"
date: 2026-12-04 05:22:50 +0900
last_modified_at: 2026-12-04 09:27:58 +0900
categories:
  - "Paper"
thumbnail:
  path: "/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/1c789033a3d29be04d559171accaf10d5593c965c3ca7c29a2ca9bfdd90d48fe.webp"
  alt: "[Paper] LLaVA: Visual Instruction Tuning"
math: true
render_with_liquid: false
---
![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/7e67a455bc105ceab350bd967757b3d1ee0354336c0650d9918caf7aea5bd20d.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/4d4ffdf5d41b40ad771f96cffa6a5019561d710f39714a4d793aadac0a49e47c.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/ec83606d58c1205897d5a3418cb19936211c5d24421b7ba889c2741a982bdc38.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/967534d3e67d502eab49b68fa5c101c97fae16b0dbfc333d7a8208374e4fb69a.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/2155e7aa65d32c08737b49a43434159998713296570b7e506cd0f91153521c9c.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/765e755d920ae6a16b25ec788edc33d113ea1a672db3afd2c2ceeac0ff6690d6.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/8d20fb12a899d44d236332882732189c4ea6f42e0a78a3b949fc7626849b1f94.jpg)

![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/ed6abadcbd367f022beebbb96d8a2982d63f945069e542a1981aa23ee401eb38.jpg)

# (Background) Instruction Tuning
**Instruction Tuning**: Pre-trained LLM을 다양한 자연어 Instruction에 맞게 적절한 Response를 생성하도록 Fine-tuning 하는 것.

기존 Language Model의 Next-token prediction 방식은 그대로 사용하되, Instruction-Response 형태의 data를 이용하여 사용자의 지시 수행 능력(Instruction-following Ability)을 향상시킴.

- **In-Context Learning**: 입력 문맥에 제공된 예시 및 정보를 활용하여 weight 업데이트 없이 작업을 수행하는 것.
- **Vicuna**: ShareGPT의 대화 data를 이용하여 LLaMA를 Fine-tuning한 LLM. (이미 자연어 지시 수행 능력을 갖추고 있는 모델)
- **CoT(Chain of Thought)**: 최종 답을 바로 생성하는 것이 아니라, 답에 이르는 중간 추론 과정을 단계별로 생성하는 방식.

# Visual Instruction Tuning
LLaVA: Large Language and Vision Assistant (NeurIPS 2023)

[Paper](https://arxiv.org/abs/2304.08485v2) / [Project Page](https://llava-vl.github.io/) / [Code](https://github.com/haotian-liu/LLaVA)

기존 NLP 분야에서 효과적이었던 Instruction Tuning을 Vision-Language Multimodal 분야로 확장하고자 한 논문.

**Text-only GPT-4를 이용한 Multimodal Instruction-following data 생성 + CLIP Vision Encoder & LLM을 연결한 모델에 대해 Instruction Tuning 수행.**

# 1. Introduction
기존 Vision Model들은 Classification, Detection, Segmentation, Captioning 등 각각의 task에서 좋은 성능을 보였지만, 특정 task에 맞게 설계되어 있으므로 사용자의 다양한 자연어 지시에 유연하게 대응하기 어려웠음. (Fixed Interface)

반대로 LLM에서는 Language를 **Universal Interface**로 활용하여 하나의 모델에서 다양한 task를 수행할 수 있었음.

→ NLP에서 효과적이었던 Instruction Tuning을 Vision-Language Model에도 적용하고자 함. (But, Multimodal Instruction-following data의 부족)

## Main Contribution
1) Multimodal Instruction-following Data: GPT-4를 이용해 기존 Image-Text pair를 Instruction-following data로 변환하는 pipeline 제안.

2) Large Multimodal Model: CLIP Vision Encoder + Vicuna를 연결하고, 생성한 data를 이용하여 End-to-End Fine-tuning.

3) Multimodal Instruction-following Benchmark: LLaVA-Bench (COCO, In-the-Wild) 제안.

4) Open-source: 생성한 data, code, model checkpoint 등을 공개.

# 2. Related Work
## Multimodal Instruction-following Agents
기존 연구는 크게 2가지 방식으로 나뉨.

- **End-to-End trained Model**: 특정 task를 수행하도록 개별 모델을 학습시키는 방식. (Vision-Language Navigation, InstructPix2Pix 등)
- **System**: LangChain 또는 LLM을 통해 외부의 여러 모델들을 조정하여 사용자의 Instruction을 수행하는 방식. (Visual ChatGPT, ViperGPT 등)

LLaVA는 여러 task를 수행할 수 있는 하나의 End-to-End trained Vision-Language Model을 구축하는 것에 목적이 있음.

## Instruction Tuning
기존 Flamingo, BLIP-2, OpenFlamingo 등의 모델에서도 시각적 정보를 활용한 task 수행은 가능하였지만, Vision-Language Instruction data를 이용한 명시적인 Instruction Tuning은 상대적으로 연구가 부족하였음. (Research Gap)

- **Visual Instruction Tuning**: 다양한 시각-언어 지시 수행 능력 향상.
- **Visual Prompt Tuning**: 적은 parameter를 이용하여 새로운 task에 효율적으로 적응.

# 3. GPT-assisted Visual Instruction Data Generation
기존 CC, LAION 등의 Image-Text pair는 많이 존재하지만, 사람이 직접 Multimodal Instruction-following data를 생성하는 것은 시간 및 비용이 많이 소요됨.

그래서 저자들은 이미 존재하는 Image-Text pair를 이용하여 GPT-4로 Instruction-following data를 생성하고자 하였음.

## Naive Expansion Method
- $X_v$: Image
- $X_c$: Caption
- $X_q$: 이미지의 내용을 설명하도록 하는 Question

```
Human: X_q X_v <STOP>
Assistant: X_c <STOP>
```

GPT-4로 이미지 설명을 요청하는 Question의 목록을 생성하고, 기존 Caption을 Response로 이용하는 방식.

하지만 해당 방식은 Instruction과 Response의 다양성이 부족하며 복잡한 reasoning을 요구하는 data를 생성하기 어려움.

## Symbolic Representation
Teacher Model로 사용하는 GPT-4는 Text-only GPT-4이므로 이미지 자체를 입력받을 수 없음. 따라서 이미지의 시각적 정보를 GPT-4가 인식할 수 있도록 2가지 Symbolic Representation을 사용함.

- **Captions**: 이미지의 전체적인 scene을 다양한 관점에서 설명.
- **Bounding Boxes**: 이미지 내 object의 종류와 공간적 위치(Spatial Location)를 표현.

```
COCO Dataset (Image, Captions, Bounding Boxes)
                       ↓
        Captions + Bounding Boxes + Seed Examples
                       ↓
                Text-only GPT-4
                       ↓
         Instruction-following Data 생성
```

Bounding Box를 함께 제공함으로써 Caption만으로는 부족할 수 있는 object 간의 공간적 관계에 대한 정보를 전달할 수 있음.

각 유형별로 사람이 소수의 Seed Example을 직접 작성하고, GPT-4의 In-Context Learning을 위한 예시로 활용함.

(Teacher Model: GPT-4 / Student Model: LLaVA)

## 3 Types of Instruction-following Data (Table 1)
**(1) Conversation**: 이미지 내 object의 종류, 개수, 행동, 위치, object 간의 상대적인 위치 등에 대한 명확한 답변이 존재하는 질문들로 대화를 구성.

**(2) Detailed Description**: 이미지의 내용을 상세하게 설명하도록 하는 Question 목록을 생성한 뒤, 각 이미지에 대해 하나의 Question을 Random Sampling하여 상세한 Description 생성.

**(3) Complex Reasoning**: 이미지의 시각적 내용 자체를 설명하는 것에서 더 나아가, 해당 시각적 정보를 바탕으로 단계적인 추론을 수행하는 data 생성.

Table 1에서는 자동차 주변에 여러 여행 가방이 있는 이미지에 대해 자동차의 종류를 물어보는 것(Conversation), 전체적인 상황을 자세히 설명하는 것(Detailed Description), 사람들이 겪고 있는 어려움을 추론하는 것(Complex Reasoning)으로 구분함.

- Conversation: 58K
- Detailed Description: 23K
- Complex Reasoning: 77K

총 158K개의 Instruction-following sample을 생성함. (약 80K unique images)

[Dataset](https://huggingface.co/datasets/liuhaotian/LLaVA-Instruct-150K)

초기 Ablation에서 ChatGPT보다 GPT-4를 이용하였을 때 Spatial Reasoning 등에서 더 높은 품질의 data가 생성되는 것을 확인함.

# 4. Visual Instruction Tuning
## 4.1 Architecture
![](https://llava-vl.github.io/images/llava_arch.png)
![](/assets/img/velog/62f3d364-1d2c-4999-be9e-64e16132b1a1/e4c5ad97bc3a13d8f1a16be8c7af1f4c9ddf064ceb05823c9567db2c06ba2144.png)


- **Vision Encoder**: Pre-trained CLIP ViT-L/14
- **Projection Layer**: Trainable Linear Projection $W$
- **Language Model**: Pre-trained Vicuna $f_\phi(\cdot)$

Input Image $X_v$를 CLIP Vision Encoder에 입력하여 Visual Feature $Z_v$를 추출함. (마지막 Transformer Layer 직전 또는 마지막 Layer의 Grid Feature를 이용)

CLIP에서 추출한 Feature의 dimension과 LLM의 Word Embedding dimension이 다르므로, Linear Projection을 이용해 LLM에 입력할 수 있는 Visual Token으로 변환함.

$$
H_v=W\cdot Z_v,\quad Z_v=g(X_v)
$$

- $Z_v$: CLIP Vision Encoder $g(\cdot)$를 통해 추출한 Visual Feature
- $W$: Trainable Projection Matrix
- $H_v$: LLM의 Word Embedding과 동일한 dimension으로 변환한 Visual Token

CLIP ViT-L/14 (224 x 224 image), Vicuna-13B를 기준으로 각 Patch의 Visual Feature는 1024 dimension으로 표현되며, 총 256개의 Patch에 대해 Linear Projection을 수행함. (CLS Token 제외)

$$
\underbrace{W}_{5120\times1024}\underbrace{Z_v}_{1024\times256}=\underbrace{H_v}_{5120\times256}
$$

각 token을 row로 표현한 Tensor 형태로 전체적인 Architecture를 나타내면 아래와 같음. (Text Token의 개수가 6개라고 가정, Special Token 생략)

```
Image X_v                      Instruction X_q
    ↓                                 ↓
CLIP Vision Encoder                Tokenizer
    ↓                                 ↓
Z_v (256, 1024)                 Embedding Layer
    ↓                                 ↓
Linear Projection W                   ↓
    ↓                                 ↓
H_v (256, 5120)                 H_q (6, 5120)
    └────────── Concatenate ──────────┘
                     ↓
                (262, 5120)
                     ↓
                Vicuna (LLM)
                     ↓
             Language Response X_a
```

Visual Token & Text Embedding을 Sequence 방향으로 concat하여 LLM에 입력하고, Vicuna 내부의 Self-Attention을 통해 시각적 정보와 자연어 정보를 함께 활용함.

Flamingo의 Gated Cross-Attention, BLIP-2의 Q-Former와 같이 복잡한 구조를 사용할 수도 있지만, 저자들은 data 중심의 실험을 빠르게 진행하기 위해 가벼운 Linear Projection을 사용함.

## 4.2 Training
### Multimodal Instruction-following Sequence
하나의 Image $X_v$에 대한 Multi-turn Conversation $(X_q^1,X_a^1,\ldots,X_q^T,X_a^T)$를 하나의 Sequence로 구성함.

$$
X_{\text{instruct}}^t=\begin{cases}
[X_q^1,X_v]\ \text{or}\ [X_v,X_q^1], & t=1\\
X_q^t, & t>1
\end{cases}
$$

- $t=1$: Image와 Question의 입력 순서를 Random하게 결정.
- $t>1$: Question만 추가로 입력. (이전 turn의 Image 및 대화 정보 활용)

```
System Message <STOP>
Human: Image + Question 1 <STOP>
Assistant: Answer 1 <STOP>
Human: Question 2 <STOP>
Assistant: Answer 2 <STOP>
```

### Auto-regressive Training Objective
$$
p(X_a\mid X_v,X_{\text{instruct}})=\prod_{i=1}^{L}p_\theta(x_i\mid X_v,X_{\text{instruct},<i},X_{a,<i})
$$

- $X_v$: Image
- $X_{\text{instruct},<i}$: 현재 예측하고자 하는 token 이전까지의 Instruction
- $X_{a,<i}$: 현재 예측하고자 하는 token 이전까지의 Answer
- $x_i$: 예측하고자 하는 Target Token
- $\theta$: 학습 가능한 parameter (논문의 $\epsilon$)

Image와 이전까지의 Instruction, Answer를 바탕으로 정답 token의 likelihood를 최대화하도록 학습함.

**Teacher Forcing**: 이전 단계에서 모델이 예측한 token이 아닌 실제 GT(Ground Truth) token을 이용하여 다음 token을 예측하도록 학습.

**Loss Masking**: 전체 Sequence를 입력하지만 System Message와 Human의 Instruction에는 Loss를 계산하지 않고, Assistant의 Answer 및 종료 token에 대해서만 Cross Entropy Loss 계산. (Table 2)

### Stage 1: Pre-training for Feature Alignment
Dataset: CC3M에서 Filtering한 595K Image-Text pairs (CC-595K)

- CLIP Vision Encoder: Frozen
- Linear Projection $W$: Trainable
- LLM(Vicuna): Frozen

$$
\theta=\{W\}
$$

Naive Expansion Method를 이용하여 Image + Question을 입력으로, 기존 Caption을 GT로 하는 Single-turn data를 구성함.

**Feature Alignment**: CLIP의 Visual Feature를 LLM에서 활용할 수 있는 표현으로 정렬하는 것.

즉, 이미 학습된 Vision Encoder와 LLM의 weight를 고정한 상태에서 $W$만 학습시켜 Visual Feature와 LLM의 Word Embedding Space 사이의 호환성을 높임. (Frozen LLM과 호환되는 Visual Tokenizer를 학습하는 과정)

### Stage 2: Fine-tuning End-to-End
- CLIP Vision Encoder: Frozen
- Linear Projection $W$: Trainable
- LLM(Vicuna): Trainable

$$
\theta=\{W,\phi\}
$$

Stage 1에서 학습한 Projection Layer와 LLM을 함께 Fine-tuning하여 이미지의 시각적 정보를 활용해 다양한 Instruction을 수행할 수 있도록 함. (Vision Encoder는 계속 Frozen)

2가지 Use Case에 대해 각각 Fine-tuning을 진행함.

- **Multimodal Chatbot**: LLaVA-Instruct-158K. Conversation은 Multi-turn, Detailed Description & Complex Reasoning은 Single-turn.
- **ScienceQA**: Question과 Context를 Instruction으로, Reasoning과 정답을 Response로 구성. (Single-turn)

# 5. Experiments
Multimodal Chatbot을 통한 Instruction-following Ability 평가 & ScienceQA를 통한 Multimodal Reasoning Ability 평가.

| | Stage 1 (Pre-training) | Stage 2 (Chatbot Fine-tuning) |
| --- | --- | --- |
| Dataset | CC-595K | LLaVA-Instruct-158K |
| Epoch | 1 | 3 |
| Learning Rate | $2\times10^{-3}$ | $2\times10^{-5}$ |
| Batch Size | 128 | 32 |

## 5.1 Multimodal Chatbot
### Qualitative Evaluation (Table 3)
GPT-4 논문의 Extreme Ironing 예시를 이용하여 비교함. (자동차 위에서 다림질을 하는 사람의 이미지)

BLIP-2와 OpenFlamingo는 이미지의 상황 자체를 단순하게 설명하거나 부정확하게 묘사하는 모습을 보였지만, LLaVA는 해당 상황이 왜 일반적이지 않은지에 대해서까지 설명함.

약 80K장의 unique image를 이용한 Instruction Tuning에도 불구하고, 학습 도메인과 다른 이미지에서 합리적인 Response를 생성하는 모습을 보임.

### Quantitative Evaluation
Image, GT Textual Description, Question으로 구성된 triplet을 이용하여 평가를 진행함.

```
Image + Question                 GT Description + Question
       ↓                                     ↓
     LLaVA                             Text-only GPT-4
       ↓                                     ↓
    Response A                           Response B
       └─────────────────┬───────────────────┘
                         ↓
                  Text-only GPT-4 (Judge)
       (Question + GT Description + Responses A, B)
                         ↓
                    Score (1~10)
```

GPT-4 Judge는 Helpfulness, Relevance, Accuracy, Level of Detail을 기준으로 각각의 Response에 대해 점수를 부여함.

$$
\text{Relative Score}=\frac{\sum\text{Score}_{\text{LLaVA}}}{\sum\text{Score}_{\text{GPT-4}}}\times100
$$

GPT-4가 이미지 자체를 입력받아 평가하는 것이 아니라 GT Description을 제공받아 Reference Response를 생성하고, 이를 비교 기준으로 사용함. (85.1%는 Accuracy가 아닌 Relative Score)

### LLaVA-Bench (COCO) (Table 4)
Dataset: COCO-Val-2014의 30 images, 90 questions (3가지 유형의 Instruction)

3가지 유형의 Instruction-following data가 실제로 모델의 지시 수행 능력에 영향을 주는지 확인하기 위한 Ablation Study.

| Training Data | Conv | Detail | Complex | All |
| --- | ---: | ---: | ---: | ---: |
| Full data | 83.1 | 75.3 | 96.5 | **85.1** |
| Detail + Complex | 81.5 | 73.3 | 90.8 | 81.9 |
| Conv + 5% Detail + 10% Complex | 81.0 | 68.4 | 91.5 | 80.5 |
| Conversation | 76.5 | 59.8 | 84.9 | 73.8 |
| No Instruction Tuning | 22.0 | 24.0 | 18.5 | 21.5 |

Instruction Tuning을 진행하지 않았을 때 21.5였던 Relative Score가 Full data를 이용하였을 때 **85.1 (+63.6 points)**까지 증가함.

Conversation data에 소량의 Detailed Description & Complex Reasoning을 추가하였을 때 전체 성능뿐만 아니라 Conversation 성능도 향상됨. (All: 73.8 → 80.5)

즉, Reasoning 능력의 향상이 대화 능력에도 도움이 될 수 있음을 보여줌.

### LLaVA-Bench (In-the-Wild) (Table 5)
Dataset: 실내외 이미지, Meme, 그림, Sketch 등 24 images, 60 questions (사람이 상세한 GT Description 작성)

새로운 도메인에 대한 Generalization 및 보다 어려운 task에서의 지시 수행 능력을 평가하기 위함.

| Model | Conversation | Detail | Complex | All |
| --- | ---: | ---: | ---: | ---: |
| OpenFlamingo | 19.3 | 19.0 | 19.1 | 19.1 |
| BLIP-2 | 54.6 | 29.1 | 32.9 | 38.1 |
| LLaVA | **57.3** | **52.5** | **81.7** | **67.3** |

LLaVA는 BLIP-2 대비 +29.2 points, OpenFlamingo 대비 +48.2 points의 성능 향상을 보임. 특히 Complex Reasoning에서의 성능 차이가 큼.

## 5.2 ScienceQA
Dataset: 약 21K개의 Multimodal Multiple Choice Questions (자연과학, 사회과학, 언어과학)

LLaVA는 CLIP의 마지막 Layer 직전 Visual Feature를 이용하고, Reasoning을 먼저 생성한 뒤 정답을 예측하도록 학습함. (12 epochs)

| Model | Accuracy (%) |
| --- | ---: |
| GPT-3.5 w/ CoT | 75.17 |
| LLaMA-Adapter | 85.19 |
| MM-CoT Large | 91.68 |
| Text-only GPT-4 | 82.69 |
| LLaVA | 90.92 |
| LLaVA + GPT-4 (Complement) | 90.97 |
| LLaVA + GPT-4 (Judge) | **92.53** |

LLaVA 단독으로도 당시 SOTA(91.68%)에 근접하는 성능을 보였음. 저자들은 추가적으로 Text-only GPT-4와 LLaVA를 결합하는 2가지 실험을 진행함.

**(1) GPT-4 Complement**: GPT-4가 이미지 등의 Context 부족으로 답변하지 못할 때 LLaVA의 정답을 사용. (90.97%)

**(2) GPT-4 as the Judge**: GPT-4와 LLaVA의 정답이 서로 다른 경우 Question과 두 모델의 결과를 GPT-4에 다시 제공하여 최종 정답을 선택하도록 함. (92.53%, 당시 SOTA)

Image Context가 존재하는 문제 중에서도 실제로 이미지 없이 해결할 수 있는 문제가 있으므로, Text-only GPT-4가 LLaVA의 오답을 수정할 수 있었음.

### Ablation Study (Table 8)

| Design Choice | Accuracy (%) | Difference |
| --- | ---: | ---: |
| Best variant | 90.92 | - |
| Last Layer Feature | 89.96 | -0.96 |
| Predict Answer First | 89.77 | -1.15 |
| No Feature Alignment Pre-training | 85.81 | -5.11 |
| 7B Model | 89.84 | -1.08 |

**(1) Visual Features**: 마지막 Layer의 Feature보다 마지막 Layer 직전 Feature를 이용하였을 때 더 좋은 성능을 보임. 저자들은 마지막 Layer가 이미지의 전역적이고 추상적인 정보에 집중하는 반면, 직전 Layer는 object의 위치 및 세부적인 정보(Local Feature)를 더 잘 포함하기 때문이라고 추측함.

**(2) Chain of Thought**: Answer-first 방식은 12 epochs에서 89.77%에 도달하였으나 Reasoning-first 방식은 6 epochs에서 해당 성능에 도달함. CoT가 최종 성능보다는 Convergence(수렴 속도) 개선에 더 큰 영향을 준다고 설명함.

**(3) Pre-training**: Stage 1을 생략하였을 때 85.81%로 가장 큰 성능 하락을 보임. Visual Feature와 Language Representation 간의 Feature Alignment가 중요함을 보여줌.

**(4) Model Size**: 13B 대신 7B LLM을 사용하였을 때 1.08 points 감소. LLM의 Model Scale 역시 성능에 영향을 줌.

# Limitations
**세부적인 이미지 정보 및 지식의 부족** (Table 6)
- 음식점 이름, 요구르트의 Brand 등을 정확하게 인식하기 위해서는 높은 해상도의 이미지와 다양한 지식(Multilingual Knowledge 등)이 필요함.

**Bag of Patches 문제**
- 냉장고 이미지에 딸기와 요구르트가 각각 존재하지만, LLaVA는 딸기 맛 요구르트가 존재한다고 잘못 답변함.
- 개별 Patch에 존재하는 시각적 정보는 파악하더라도, object 간의 복잡한 관계와 전체적인 의미(Semantics)를 잘 파악하지 못하는 경우가 존재함.

**Instruction-following Data의 한계** (개인적인 해석)
- Teacher Model이 실제 Image가 아닌 Captions & Bounding Boxes를 이용하므로, 해당 표현에 포함되지 않은 세부적인 시각적 정보는 data 생성 과정에서 활용하기 어려움.
- Teacher Model의 잘못된 추론이 학습 data에 포함될 경우 Hallucination을 학습하게 될 가능성도 존재함.

# 6. Conclusion
Text-only GPT-4를 활용하여 Multimodal Instruction-following data를 생성하고, 간단한 Vision Encoder + Linear Projection + LLM 구조에서도 Visual Instruction Tuning을 통해 다양한 시각-언어 지시 수행 능력을 향상시킬 수 있음을 보여줌.

복잡한 Architecture의 설계보다는 **Instruction-following Data의 생성 및 Visual Feature Alignment, Instruction Tuning의 효과**를 보여주었다는 것에 의의가 있음.
