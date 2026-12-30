---
title: "[Paper] SAM: Segment Anything"
date: 2026-12-30 02:38:53 +0900
last_modified_at: 2026-12-30 09:47:28 +0900
categories:
  - "Paper"
thumbnail:
  path: "/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/21033cd6d0c1825a4de328d8217b565e6e87cc75aaf0990a454172f87b675b4c.webp"
  alt: "[Paper] SAM: Segment Anything"
math: true
render_with_liquid: false
---
![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/698cfded1da9e8c029552443143ef83f4e3c8190973eaa83209c3f4eac48114c.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/263afefd84712616f7a4f8abfc9be1e373531910a70769625da11b2014a5d692.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/cbd680713c8b6d73bc254b30454513ef847054545f451c95f6eab21053d10ca8.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/4fdc25a8bf8e67d96fffa2177de3e20404d639c171750e1e8a1123634e20cd7d.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/51835dc46d3851f5b306a03c7298bd1e3aeb0eb0a71f9eba0dc1a6d49d0dc4ce.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/faac263975483f72604677684d6129c4a346924bf3364070309660aecd602ebf.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/ce0f954fb4e1ee45a58c7d2276a7927837736be0a5753c81a4d3581356adae8f.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/04499c3e47be062fee4d8bc5bbab9e66a789f00575ce8e505e1cdbc4726c2288.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/5efeacc9a81da5799b68d35c406e6fd624d63beb2519590dc5a079f3d2e3ae32.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/9abedc499a179a22b31c93dfd85610c3747455156b5ac4997d12c7115d6af510.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/cefdbb91ece88ca984538d3b96df3c17050fc731a92a5d4616b402d87aa650d1.webp)

![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/de7292f251400ae1f385e5dcb7bd91b9bbfe492a5588d98dfa2dbd4a8ebd7323.webp)

# (Background) Image Segmentation
Object Detection에서는 Bounding Box로 물체의 위치를 나타냄. Image Segmentation에서는 물체에 해당하는 pixel을 구분하여 **Mask**로 나타냄.

e.g.) 도로 위에 사람 3명이 있는 이미지라고 가정.

- **Semantic Segmentation** — 3명 모두 person으로 분류함. 어느 pixel이 누구에게 속하는지는 구분하지 않음.
- **Instance Segmentation** — 같은 person Class에 속하더라도 3명을 각각 다른 Mask로 구분함.
- **Panoptic Segmentation** — 개별 사람을 구분하면서 도로, 하늘 등의 영역에도 Class를 할당함.

# Segment Anything
SAM (Segment Anything Model), ICCV 2023

[Paper](https://arxiv.org/abs/2304.02643) / [Project Page](https://segment-anything.com/) / [Code](https://github.com/facebookresearch/segment-anything)

Image Segmentation을 위한 **Foundation Model**을 구축하고자 한 논문.

# 1. Introduction
NLP에서는 Next-token Prediction으로 사전학습한 Language Model에 서로 다른 Prompt를 입력하여 번역, 요약, 질의응답 등을 수행할 수 있음.

저자들은 Image Segmentation에서도 이와 같은 역할을 할 수 있는 **공통의 학습 목표**를 정의하고자 하였음.

사용자가 고양이를 Click하든, Object Detector가 고양이의 Bounding Box를 예측하든 모델이 할 일은 동일함.

→ 주어진 **Prompt가 가리키는 영역을 분할**하는 것.

다만 이러한 모델을 학습시키기 위해선 다양한 object에 대한 Mask가 필요함. Image-Text pair와 달리 대규모의 Image-Mask pair를 웹에서 바로 수집하기 어려웠음.

## Main Contribution (Figure 1)
1. **Task** — 임의의 Prompt에 대해 유효한 Mask를 반환하는 Promptable Segmentation 제안.
2. **Model** — 같은 이미지에 여러 Prompt를 입력하고 결과를 빠르게 수정할 수 있는 SAM 설계.
3. **Data** — SAM을 이용해 Mask를 수집하고, 수집한 데이터로 다시 SAM을 학습시키는 Data Engine 구축.

# 2. Segment Anything Task
## Promptable Segmentation
Prompt는 이미지 내에서 분할하고자 하는 대상을 지정하는 정보임.

- **Point** — 해당 위치를 Mask에 포함할지(Foreground), 제외할지(Background) 지정.
- **Bounding Box** — 분할할 object가 위치하는 범위를 지정.
- **Mask** — 이전에 예측한 Mask 등을 입력하여 분할 결과를 수정.
- **Text** — 자연어로 대상을 지정. (7.5절에서 별도로 실험)

## Valid Mask & Ambiguity (Figure 3)
e.g.) 가방의 주머니에 Point를 하나 찍었을 때 SAM이 예측한 3개의 Mask.

```
                    ┌─ 가방을 멘 사람
Point on Pocket ────┼─ 가방
                    └─ 가방의 주머니
```

Point의 좌표만으로 사용자가 원하는 분할 단위를 알 수 없음. 따라서 가능한 해석 중 **적어도 하나에 대해 유효한 Mask**를 반환하는 것을 목표로 함.

## Pre-training
기존 Interactive Segmentation은 사용자가 여러 번의 Click을 통해 최종적으로 원하는 Mask를 얻는 데 목적이 있음.

SAM은 사용자가 추가 정보를 제공하기 전인 **첫 번째 Click부터** 유효한 결과가 나오도록 하고자 하였음.

이 차이가 중요한 이유는 Automatic Mask Generation에서는 사용자가 직접 Point를 찍어주거나 결과를 수정해 주지 않기 때문임.

## Zero-shot Transfer
여기서 Zero-shot은 새로운 task에 맞춰 SAM의 weight를 추가로 학습하지 않고 적용하는 것을 의미함.

기존 Multi-task Model은 학습 시 미리 정의한 여러 task를 하나의 모델로 수행함.

SAM의 경우 Promptable Segmentation을 학습한 뒤, 추론 시 입력할 Prompt를 어떻게 구성하느냐에 따라 다른 task에 활용할 수 있음.

- 이미지 전체에 일정한 간격으로 Point를 찍으면 → **Object Proposals**
- Detector가 찾은 각 object의 Box를 입력하면 → **Instance Segmentation**

이처럼 다른 모델이나 알고리즘의 출력을 SAM의 입력으로 이용하여 하나의 시스템을 구성할 수 있음. (Compositionality)

# 3. Segment Anything Model
## Architecture
![image](/assets/img/velog/dd28c99b-4522-4f92-b368-dbfc8f5e552f/698cfded1da9e8c029552443143ef83f4e3c8190973eaa83209c3f4eac48114c.webp)

(세부 Architecture 및 Two-Way Transformer 연산 과정은 필기로 대체함.)

- **Image Encoder** — MAE로 사전학습한 ViT를 이용해 Image Embedding 추출.
- **Prompt Encoder** — Point, Box 등의 Sparse Prompt와 Mask 형태의 Dense Prompt를 Embedding으로 변환.
- **Mask Decoder** — Image와 Prompt 정보를 결합해 Mask 및 각 Mask의 IoU Score 예측.

동일한 이미지에서 Click을 추가하더라도 이미지는 변하지 않으므로, 연산량이 큰 Image Encoder를 한 번만 실행하고 **Image Embedding을 재사용**함.

이후 Prompt Encoder와 Mask Decoder를 실행하는 데 약 50ms가 소요됨. (Web Browser, CPU 기준)

## Resolving Ambiguity
하나의 Point가 여러 영역을 가리킬 때 결과를 하나만 출력하도록 학습하면 유효한 Mask들이 평균화될 수 있음.

SAM은 Whole, Part, Subpart처럼 영역이 중첩되는 경우를 고려하여 단일 Point에 **3개의 Mask 후보**를 생성함.

### Training
각 후보와 Ground Truth (GT) Mask 사이의 Loss를 계산하고, 가장 작은 값만 Mask Loss로 사용함.

$$
L_{mask}=\min_{i\in\{1,2,3\}}\mathcal{L}(M_i,M_{GT})
$$

- $M_i$는 예측한 Mask 후보, $M_{GT}$는 해당 학습 sample의 정답 Mask.
- 각 후보의 분할 Loss에는 Focal Loss와 Dice Loss를 20 대 1의 비율로 사용함.

e.g.) GT가 가방이고 두 번째 후보가 가방을 가장 잘 분할하였다면, 두 번째 후보의 분할 Loss만 역전파함.

다른 후보까지 가방에 맞추도록 강제하지 않으므로 서로 다른 영역을 예측할 수 있음. 후보별로 Whole, Part, Subpart를 미리 할당하지는 않음.

### Inference
실제 추론에서는 GT가 없으므로 각 후보의 품질을 예측하는 IoU Prediction Head를 이용함.

- 학습 시에는 각 후보의 실제 IoU와 예측 IoU 간의 MSE를 최소화함.
- 추론 시 하나의 결과가 필요하면 **예측 IoU가 가장 높은 Mask**를 선택함.

## Interactive Training
실제 사용자가 분할 결과를 보고 Click을 추가하는 과정을 Mask당 11 rounds에 걸쳐 시뮬레이션함.

1. GT Mask를 기준으로 Point 또는 Box를 생성하여 SAM에 입력.
2. 예측 Mask와 GT Mask를 비교하여 잘못 분할된 영역 확인.
3. 해당 영역에서 추가 Point를 추출하고 이전 Mask 예측과 함께 다시 입력.

놓친 영역에는 Foreground Point를, 불필요하게 포함한 영역에는 Background Point를 추가함.

# 4. Segment Anything Data Engine
모든 Mask를 사람이 직접 그리는 데 드는 시간과 비용을 줄이기 위해, 기존 공개 Dataset으로 학습한 SAM을 Annotation Tool로 활용함.

```
        SAM ──── Annotation ───→ Image + Mask
         ↑                            │
         └──────── Re-training ───────┘
```

수집한 Mask로 모델을 개선할수록 사람이 직접 수정할 부분이 줄어들고 더 많은 Mask를 수집할 수 있음. (**Model-in-the-loop**)

## Stage 1. Assisted-manual
**사람이 분할할 대상을 지정하고 SAM이 Mask를 생성함.**

Annotator가 Foreground / Background Point를 입력하고, 필요한 경우 Brush와 Eraser를 이용하여 pixel 단위로 수정함.

사람이나 자동차처럼 개별적으로 구분되는 **Things**와 하늘, 도로 등의 **Stuff**를 모두 분할함. 이때 Mask만 수집하고 Class Label은 따로 수집하지 않음.

이 단계에서 모델을 6차례 재학습하였으며 Mask당 평균 Annotation 시간은 **34초 → 14초**로 감소함.

120K images에서 총 4.3M masks를 수집함.

## Stage 2. Semi-automatic
사람은 눈에 잘 띄는 object부터 분할하는 경향이 있음. **Mask의 다양성**을 높이기 위해 쉽게 찾을 수 있는 object는 미리 분할해 두고, Annotator가 남은 영역에 집중하도록 함.

### Bounding Box Detector
Stage 1에서는 Class Label을 수집하지 않았는데 어떻게 Object Detector를 학습할 수 있을까?

각 Mask를 감싸는 Bounding Box를 구하고, 모든 Box에 하나의 공통된 Class인 object를 할당함. (Class-agnostic Detection)

1. 학습한 Detector로 새로운 이미지에서 Bounding Box 예측.
2. 각 Box를 SAM의 Prompt로 입력하여 Mask 생성.
3. Annotator가 아직 분할되지 않은 object를 찾아 Mask 추가.

180K images에서 5.9M masks를 추가 수집함. 자동 생성 Mask를 포함하면 이미지당 평균 Mask 수가 **44개에서 72개로 증가**함.

반면 사람이 Mask 하나에 소요한 시간은 다시 34초로 증가함. 상대적으로 분할하기 어려운 object가 남았기 때문임.

## Stage 3. Fully automatic
이미지 전체에 32 × 32 Grid를 구성하고 **1,024개의 Point를 각각 독립적인 Prompt로 입력**함.

Grid Point가 우연히 주머니 위에 놓여도 주머니, 가방, 사람을 모두 후보로 얻을 수 있음. 3절에서 설명한 Ambiguity 처리가 자동화에 활용되는 부분임.

### Mask Filtering
이미지 전체에 Point를 찍으면 부정확한 Mask뿐만 아니라 같은 object를 가리키는 여러 Mask가 생성됨.

1. **Predicted IoU** — 모델이 추정한 Mask 품질이 낮은 후보를 제거함.
2. **Stability** — Foreground를 결정하는 Threshold를 조금 높이거나 낮춰도 분할 영역이 유사한지 확인함.
3. **NMS** — 겹치는 후보 중 동일한 object를 중복해서 예측한 결과를 제거함.

작은 object의 경우 이미지 일부를 확대한 Crop에도 동일한 과정을 적용함.

→ 이미지당 평균 약 100개의 Mask를 얻었으며, 이 과정을 11M images에 적용하여 SA-1B를 구축함.

# 5. Segment Anything Dataset
**SA-1B (Segment Anything 1 Billion)**

- 11M images, 1.1B masks. (약 1,100만 장의 이미지와 11억 개의 Mask)
- 기존 Open Images 대비 이미지 수는 약 11배, Mask 수는 약 400배.
- 이미지 사용 권한을 확보하고 얼굴 및 차량 번호판은 Blur 처리함.

최종 공개 Dataset에는 Stage 3에서 **자동 생성한 Mask만** 포함됨.

## Mask Quality
전체 Dataset에서 무작위로 500장의 이미지를 선정하고, 해당 이미지의 약 50K개 Mask를 전문 Annotator가 직접 수정함.

수정 전후의 Mask를 비교한 결과, 전체 Mask pair의 **94%에서 IoU가 0.9를 초과**함. IoU는 두 Mask의 교집합 면적을 합집합 면적으로 나눈 값임.

## Mask Properties (Figure 5, 6)
- **위치** — LVIS, ADE20K에 비해 이미지 모서리에 위치한 영역을 더 많이 포함함.
- **크기** — 이미지 전체 면적에 비해 크기가 작거나 중간 정도인 Mask의 비율이 높음.
- **형태** — Mask 크기의 영향을 통제한 뒤 비교하였을 때 형태의 복잡도는 다른 Dataset과 유사함.

# 6. Segment Anything RAI Analysis
Responsible AI (RAI) 관점에서 SA-1B에 어떤 지역의 데이터가 포함되었는지, SAM의 분할 성능이 사람의 특성에 따라 달라지는지를 각각 분석함.

## Geographic and Income Representation
SA-1B는 COCO, Open Images에 비해 아시아·오세아니아, 유럽 및 중간 소득 국가의 이미지 비율이 높았음.

다만 세 Dataset 모두 아프리카와 저소득 국가의 대표성이 부족하였음. (SA-1B의 저소득 국가 이미지 비율은 0.9%)

## Fairness in Segmenting People
사람 영역에 1개 또는 3개의 Point를 입력한 뒤 외관상 성별 표현, 연령대, 피부색에 따라 분할 성능에 차이가 있는지 비교함.

- 성별 표현 및 피부색에 따른 분할 성능은 전반적으로 유사함.
- 고연령으로 인식된 집단의 성능이 상대적으로 높았으나 신뢰구간이 넓음.
- 의류 분할 실험에서는 성별 표현에 따른 편향의 징후가 나타남.

여기서 평가한 것은 **이미 Point로 지정된 사람을 얼마나 잘 분할하는지**임.

e.g.) Detector가 특정 집단의 사람을 자주 놓친다면 SAM에 전달되는 Box부터 줄어듦. 위 실험만으로는 이런 시스템 전체의 편향을 판단하기 어려움.

# 7. Zero-Shot Transfer Experiments
SAM이 학습 당시 접하지 않은 Dataset에서도 유효한 Mask를 생성하는지, Prompt를 구성하는 방식에 따라 다른 task에도 활용할 수 있는지 평가함.

## 7.1 Zero-Shot Single Point Valid Mask Evaluation
23개의 Segmentation Dataset에서 GT Mask 내부의 중심점 하나를 Foreground Point로 입력함. 비교 모델은 Interactive Segmentation Model인 RITM.

### mIoU & Human Evaluation
예측 Mask와 GT Mask 사이의 IoU를 평균한 mIoU를 이용함. 이때 하나의 Point에 여러 결과가 가능해도 Dataset에는 그중 하나만 정답으로 기록된 경우가 있음.

- Dataset의 GT → 가방 전체.
- SAM이 선택한 결과 → 가방의 주머니.

주머니의 경계를 정확히 분할하더라도 가방 전체에서 주머니가 차지하는 면적이 작다면 IoU는 낮아짐.

따라서 일부 Dataset에 대해서는 사람이 직접 Mask의 품질을 1점에서 10점 사이로 평가하도록 함.

### SAM vs. SAM (Oracle) (Figure 9)
- **SAM** — 모델의 예측 IoU가 가장 높은 Mask를 사용.
- **SAM (Oracle)** — GT와 실제 IoU가 가장 높은 Mask를 사용.

기본 방식에서는 **23개 중 16개 Dataset**에서 RITM보다 mIoU가 높았으며, Oracle에서는 23개 모두 높았음.

Oracle은 **정답을 확인한 뒤 후보를 선택**한 결과임. 모델이 GT에 가까운 Mask를 생성하는 것과 그 Mask를 실제로 선택하는 것을 구분하기 위해 비교함.

실제로 DRAM과 IBD에서는 SAM의 mIoU가 RITM보다 낮았지만, 사람이 평가한 Mask 품질은 SAM이 더 높았음.

Point의 개수를 늘릴수록 모델 간 성능 차이는 줄었으며, 중심점 대신 무작위 Point를 입력했을 때는 SAM의 강점이 더 두드러짐.

## 7.2 Zero-Shot Edge Detection
Mask 내부와 외부의 경계에서는 해당 pixel이 Foreground일 확률이 크게 변함.

BSDS500에서 16 × 16 Point Grid로 Mask를 생성한 뒤, **Mask Probability Map에 Sobel Filtering**을 적용해 경계를 추출함.

기존 Zero-shot 방식보다 좋은 성능을 보였지만 BSDS500으로 학습한 전문 모델에는 미치지 못함.

Figure 10에서 SAM은 GT에서 생략된 창문 경계까지 검출함. 실제로 존재하는 경계라도 GT에 없으면 False Positive로 집계되므로 Precision이 낮아질 수 있음.

## 7.3 Zero-Shot Object Proposals
**Object Proposal**은 이미지 내 object가 존재할 만한 후보 영역을 찾는 task. 이때 해당 object의 Class까지 맞힐 필요는 없음.

Stage 3의 Automatic Mask Generation 과정에서 얻은 Mask를 각각 하나의 Proposal로 이용함.

LVIS에서 이미지당 최대 1,000개의 후보를 이용해 실제 object를 얼마나 잘 찾아내는지 평가함. (Mask AR@1000, Average Recall)

- 전체 AR은 LVIS로 학습한 ViTDet-H가 63.0, SAM이 59.3.
- 반면 **Rare Category**에서는 SAM이 65.8로 ViTDet-H보다 7.5 points 높았음.

하나의 Mask만 출력하도록 학습한 SAM과 비교하였을 때도 복수의 Mask를 생성하는 방식이 모든 AR 지표에서 더 좋은 성능을 보임.

## 7.4 Zero-Shot Instance Segmentation
ViTDet이 예측한 Class는 그대로 사용하고, 각 Bounding Box를 SAM의 Prompt로 입력해 개별 object의 Mask를 얻음.

여기서 **Zero-shot에 해당하는 부분은 Mask 생성**임. ViTDet은 해당 Dataset으로 학습한 모델임.

### Mask AP & Human Rating (Table 5, Figure 11)
두 평가에서는 입력으로 사용한 Bounding Box의 조건도 다름.

- **Mask AP** — ViTDet이 예측한 Box를 이용해 생성한 Mask를 Dataset의 GT와 비교.
- **Human Rating** — 두 모델에 동일한 LVIS GT Box를 입력하고 사람이 Mask 품질을 평가.

| 평가 기준 | ViTDet-H | SAM |
| --- | ---: | ---: |
| COCO Mask AP | **51.0** | 46.5 |
| LVIS Mask AP | **46.6** | 44.7 |
| LVIS Human Rating (10점) | 7.9 | **8.1** |

Mask AP는 두 Dataset 모두 ViTDet-H가 높았지만, **사람이 평가한 Mask 품질은 SAM이 더 높았음.**

e.g.) LVIS의 GT Mask는 단순 Polygon으로 구성되어 물체 내부에 뚫린 구멍이 반영되지 않음. 실제 형태에 맞게 구멍을 제외하면 GT 기준으로는 오차가 발생함.

저자들은 ViTDet이 학습 시 이러한 **Annotation Bias**까지 학습하여 GT 기반 평가에서 유리할 수 있다고 설명함.

## 7.5 Zero-Shot Text-to-Mask
SA-1B에는 각 Mask가 어떤 object인지 설명하는 Text Annotation이 없음.

저자들은 CLIP의 Image Embedding과 Text Embedding이 의미적으로 정렬되어 있다는 점을 이용함.

- **Training** — 수동 수집한 Mask에 해당하는 이미지 영역에서 CLIP Image Embedding을 추출하여 SAM의 Prompt로 사용.
- **Inference** — 분할하고자 하는 대상을 자연어로 입력하고, CLIP Text Encoder가 생성한 Text Embedding을 동일한 위치에 입력.

Figure 12에서 동일한 자동차 이미지에 서로 다른 Prompt를 입력한 결과임.

- `a wheel` → 자동차 바퀴를 분할함.
- `a wiper` → 와이퍼와 다른 영역을 분할함.
- `a wiper` + Point → 와이퍼 위에 Point를 추가하자 해당 와이퍼를 분할함.

앞선 실험과 달리 **Text Prompt를 처리할 수 있도록 학습 방식을 변경**한 Proof-of-Concept 실험임.

## 7.6 Ablations (Figure 13)
### Data Engine Stages
Stage 1부터 각 단계에서 수집한 데이터를 누적하여 학습할수록 mIoU가 증가함.

세 단계의 데이터를 함께 사용할 때는 수동·반자동 Mask의 비율이 낮아 해당 Mask를 10배 Oversampling한 설정에서 성능이 가장 좋았음.

자동 생성 Mask만 이용한 경우에도 전체 데이터를 이용한 경우와의 차이는 약 **0.5 mIoU points**에 그침.

→ 최종 SAM의 학습 과정을 단순화하기 위해 Stage 3의 데이터만 이용함.

단, Stage 1과 2의 Mask는 자동 Annotation이 가능한 수준까지 SAM을 개선하는 데 사용됨. **Data Engine을 구축할 때와 최종 SAM을 학습할 때 사용한 데이터가 다름.**

### Data & Model Scaling
- **Training Data** — 0.1M images에서는 mIoU가 크게 감소함. 1M images로는 전체 11M images에 근접한 성능을 보임. (1M images에도 약 100M masks 포함)
- **Image Encoder** — ViT-B에서 ViT-L로 확장했을 때의 성능 향상에 비해 ViT-L에서 ViT-H로 확장했을 때의 추가 향상은 작았음.

# 8. Discussion
## Foundation Model
Image Encoder는 MAE를 이용해 Self-supervised Learning으로 초기화하였지만, 저자들은 SAM의 분할 능력 대부분이 대규모 **Supervised Learning**에서 비롯되었다고 설명함.

자동으로 생성한 Mask도 최종 학습 시에는 각 Prompt에 대응하는 정답으로 사용되기 때문임.

## Limitations
- 얇거나 복잡한 구조를 놓치거나 실제 object와 떨어진 작은 영역을 Mask에 포함하는 경우가 있음.
- Point가 충분히 주어지면 Interactive Segmentation에 특화된 모델이 더 높은 IoU를 얻을 수 있음.
- Image Embedding을 계산하는 시간까지 포함하면 무거운 Image Encoder를 사용하는 SAM의 전체 추론이 실시간인 것은 아님.
- Text Prompt만으로 의도한 object를 정확히 지정하기 어려운 경우가 있음.

### Semantic & Panoptic Segmentation
처음의 예시에서 SAM이 3명의 사람과 도로, 하늘을 각각 정확하게 분할했다고 가정하자.

- **Semantic Segmentation** — 서로 다른 3개의 Mask에 모두 person이라는 Class를 할당해야 함.
- **Panoptic Segmentation** — 3명을 각각 구분하면서 도로, 하늘을 포함한 모든 pixel의 Class도 예측해야 함.

SAM이 생성한 Mask만으로는 각 영역의 Class를 알 수 없음. 저자들은 두 task를 간단한 Prompt만으로 수행하는 방법이 아직 명확하지 않다고 밝힘.
