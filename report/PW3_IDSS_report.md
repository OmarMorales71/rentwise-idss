<div class="titlepage">

UPC – URV – UB

Master in Artificial Intelligence

Intelligent Decision Support Systems

Fall semester \[YEAR\]

**Practical Work 3**

Building an Intelligent Decision Support System

**\[Full title of your IDSS project\]**

Team \[Team number\]

|                  |
|:----------------:|
| **Team members** |
|                  |
|                  |
|                  |
|                  |

\[Submission date\]

</div>

# Abstract

\[Write a concise summary of the problem domain, the decision-making problem, the proposed IDSS, the data and methods used, the main results, and the conclusions.\]

**Keywords:** Intelligent Decision Support System; \[domain\]; \[method\]; \[data-driven model\]; \[knowledge-based component\].

# Team Contributions

\[Briefly summarize how the work was coordinated and how the members contributed. The detailed task assignment and time sheet are provided in <a href="#ch:teamwork" data-reference-type="ref" data-reference="ch:teamwork">12</a>.\]

# Description of the Domain of Application

## Domain Overview

\[Describe the application domain, its context, relevant stakeholders, and why the problem matters.\]

## Problem Statement

\[Define the concrete problem addressed by the system. Explain the current situation and the limitations of existing decision-making processes.\]

## Objectives and Scope

- **General objective:** \[Main objective of the IDSS.\]

- **Specific objective 1:** \[Objective.\]

- **Specific objective 2:** \[Objective.\]

- **Scope and assumptions:** \[What is and is not covered.\]

## Available Data and Information

\[Summarize the available datasets, databases, expert knowledge, and any important data availability constraints.\]

# Main Identified Decisions

\[Identify the decisions that the system is intended to support. Explain who makes each decision, when it is made, what information is needed, and what the possible outcomes are.\]

<div id="tab:decisions">

| **ID** | **Decision**   | **Decision-maker** | **Information required / expected output** |
|:-------|:---------------|:-------------------|:-------------------------------------------|
| D1     | \[Decision 1\] | \[Actor\]          | \[Information and output\]                 |
| D2     | \[Decision 2\] | \[Actor\]          | \[Information and output\]                 |
| D3     | \[Decision 3\] | \[Actor\]          | \[Information and output\]                 |

Main decisions supported by the proposed IDSS.

</div>

# Functional Architecture of the IDSS Prototype

## System Actors and User Roles

\[Describe the types of users who interact with the system and their responsibilities.\]

<div id="tab:actors">

| **Actor** | **Responsibilities** | **System functionalities** |
|:----------|:---------------------|:---------------------------|
|           | \[Responsibilities\] | \[Functionalities\]        |
|           | \[Responsibilities\] | \[Functionalities\]        |
|           | \[Responsibilities\] | \[Functionalities\]        |

Actors, responsibilities, and functionalities.

</div>

## General Architecture

\[Explain how your design instantiates the general IDSS architecture presented in class. Describe the data, model, knowledge, inference, user-interface, and explanation components as applicable.\]

<figure id="fig:architecture">

<figcaption>Illustrative functional architecture. Replace or adapt the components and connections to match your implemented system.</figcaption>
</figure>

## Modules and Information Flow

\[Describe each module, its inputs and outputs, and how information flows between modules.\]

## Software Tools and Technologies

<div id="tab:tools">

| **Tool / language** | **Version** | **Purpose in the project**      |
|:--------------------|:------------|:--------------------------------|
|                     | \[Version\] | \[Data processing / modelling\] |
|                     | \[Version\] | \[Data storage\]                |
|                     | \[Version\] | \[User interface / deployment\] |

Software tools, languages, and their purpose.

</div>

# Data Pre-processing Summary

## Data Sources

\[Describe each raw dataset or database: source, URL or access details, variables, number of records, time period, and license if relevant.\]

## Data Understanding and Quality Assessment

\[Describe the exploratory analysis and quality issues found, such as missing values, duplicates, outliers, inconsistent formats, class imbalance, or noisy records.\]

## Pre-processing Pipeline

\[Explain the operations applied, why they were needed, and the order in which they were performed.\]

<figure id="fig:preprocessing">

<figcaption>Example data pre-processing pipeline. Adapt it to the actual workflow.</figcaption>
</figure>

## Final Dataset

\[Report the final dataset dimensions, selected features, target variable (if any), and any relevant changes after preprocessing.\]

<div id="tab:datasets">

| **Dataset**  | **Records** | **Features** | **Notes**                      |
|:-------------|:------------|:-------------|:-------------------------------|
| Raw          | \[N\]       | \[N\]        | \[Source / issues\]            |
| Preprocessed | \[N\]       | \[N\]        | \[Cleaning / transformations\] |
| Training     | \[N\]       | \[N\]        | \[Split details\]              |
| Testing      | \[N\]       | \[N\]        | \[Split details\]              |

Summary of datasets before and after preprocessing.

</div>

# Data-driven IDSS Models

## Modelling Objectives

\[Explain which decision-support tasks are addressed by data-driven modelling and why the selected approaches are appropriate.\]

## Model 1: \[Model name\]

### Method and Rationale

\[Describe the algorithm, its role in the IDSS, and why it was selected.\]

### Inputs, Outputs, and Configuration

\[Specify features, target, important hyperparameters, and output format.\]

### Training Procedure

\[Describe the training process, validation strategy, and software used.\]

### Results

\[Present relevant results using tables or figures. Explain what the results mean for the decisions supported.\]

<div id="tab:modelresults">

| **Metric** | **Value** |
|:-----------|:---------:|
|            | \[Value\] |
|            | \[Value\] |
|            | \[Value\] |

Example model evaluation results. Replace metrics with those appropriate to your task.

</div>

## Additional Models (if applicable)

\[Repeat the previous model structure for each additional model. Include descriptive, discriminant, predictive, or associative models as appropriate.\]

## Model Output and Integration

\[Explain how trained models are represented and used at system runtime. For example, describe how a trained decision tree is converted into machine-readable rules and evaluated on new cases.\]

# Data Post-processing and Model Validation

## Post-processing

\[Describe how model outputs are transformed into useful information for users, including ranking, thresholds, aggregation, formatting, or explanation.\]

## Validation Strategy

\[Describe the validation design, test data, baselines, metrics, and safeguards against data leakage.\]

## Validation Results

\[Present the validation results and interpret them in relation to the intended decisions.\]

## Limitations and Reliability

\[Discuss uncertainty, bias, generalizability, data limitations, and cases where recommendations should be reviewed by a human.\]

# Model-driven IDSS Techniques

The model-driven part of RentWise turns the renter's preferences and the price evidence into the Shortlist, Review, or Skip recommendation. It implements the personal-fit assessment and the recommendation described in the chapter *Main Identified Decisions*, and receives the price position from the data-driven component. All of its logic is contained in the Python package `rentwise`, and every numerical parameter is a named constant in `rentwise/config.py`. The values reported in this chapter are initial values chosen by the team; they have not been validated and are to be tuned during model validation.

## Knowledge-based Component

The knowledge represented in the component is of two kinds. The first is knowledge about the renter, elicited directly through the first decision: for each criterion that matters to them, the renter states a target value and a weight between 0 and 1, and a weight of 1.0 marks the criterion as non-negotiable. The criteria are limited to what the listings record: the monthly budget, the floor area, the numbers of bedrooms and bathrooms, the 27 amenities of the cleaned dataset (parking, pool, in-unit washer and dryer, and so on), and whether cats and dogs are allowed.

The second kind is domain knowledge, built by the team from the decision objectives, from multi-criteria decision analysis, and from the properties of the data. It consists of three structures:

- **Satisfaction functions** that express how far a listing satisfies each criterion, as a degree between 0 and 1. They encode the idea that a rent slightly above the budget, or a floor area slightly below the target, is a partial and not a complete failure.
- **Rules for missing information.** A criterion that the listing does not state, such as an unstated pet policy or a missing amenity list, is *unverifiable*: it is neither counted as satisfied nor as failed, but excluded from the score and reported to the renter. This follows directly from the two failure modes of the system: counting it as failed would sacrifice opportunity preservation, and counting it as satisfied would hide a real risk to financial protection.
- **Recommendation rules** that combine the personal fit, the veto of non-negotiable criteria, and the price position into a class, in the fixed order of precedence of the chapter *Main Identified Decisions*.

The listing and the preferences are represented as two simple data structures, `Listing` and `Preference`, so that the user interface and the later integration of the system share a single vocabulary of criteria. The criterion names are those of the cleaned dataset, for example `amenity_washer_dryer`.

## Reasoning Mechanism

The component reasons in three steps, matching the analysis and synthesis stages of the architecture. They are invoked through a single function, `assess(listing, preferences, price_assessor)`, which returns the class, the rule that decided it, the reasons, and the underlying personal-fit and price assessments.

**Evaluation of each criterion.** For every preference with a non-zero weight, the corresponding satisfaction function of Table "Satisfaction functions" is applied to the listing. The result is a degree *s<sub>i</sub>* in [0, 1], or *unknown* when the listing does not state the information.

**Aggregation with the Weighted Sum Model.** Let *V* be the set of criteria whose satisfaction is known and *w<sub>i</sub>* their weights. The personal-fit score is the weighted mean

*F* = Σ<sub>i∈V</sub> *w<sub>i</sub> s<sub>i</sub>* / Σ<sub>i∈V</sub> *w<sub>i</sub>*,

so the weights are renormalised over the verifiable criteria only, and *F* remains between 0 and 1 whatever the number of unknown criteria. When no weighted criterion is verifiable, the score is undefined. Each criterion's contribution is kept, so that the explanation can name the criteria that lowered the score most. In parallel, the veto is checked: a non-negotiable criterion whose satisfaction is known and lower than 1 is a veto. A non-negotiable criterion whose satisfaction is unknown is not a veto; it is passed to the rules as an open question.

**Rule-based classification.** The recommendation rules are evaluated in order, and the first rule whose condition holds determines the class. This forward, first-match inference makes the order of precedence explicit: a veto outweighs any price or fit evidence, firm negative evidence outweighs doubtful evidence, and a Shortlist is only issued when nothing calls for caution. Together with the class, the rules produce the explanation: the rule that fired and its conditions, the personal-fit score, the criteria that limited it with their degree of satisfaction, the criteria to ask the advertiser about, the gap between the asking rent and the reference, and the number of comparable listings behind it.

The asymmetry of the rules reflects the cost of the two errors. Skip is reached only through firm evidence: a verified failure of a non-negotiable criterion, a clearly insufficient fit, or a clear price gap supported by enough comparable listings. Every uncertain case falls through to Review.

## Example Rules or Knowledge Structures

The numerical criteria share the same shape: satisfaction is complete up to the target and decreases linearly to zero at the end of a tolerance band. The budget band is relative, because a gap of 100 USD matters more on a budget of 800 USD than on one of 3,000 USD; the floor-area band is relative for the same reason; the bedroom and bathroom bands are absolute, because these quantities take only a few discrete values.

<div id="tab:satisfaction">

| **Criterion** | **Satisfaction *s*** | **Parameter (initial value)** |
|:--|:--|:--|
| Budget | 1 if *x* ≤ *t*; 0 if *x* ≥ *t*(1+β); linear in between | β = 0.20 (`BUDGET_TOLERANCE`) |
| Floor area | 1 if *x* ≥ *t*; 0 if *x* ≤ *t*(1−α); linear in between | α = 0.25 (`SQUARE_FEET_TOLERANCE`) |
| Bedrooms | 1 if *x* ≥ *t*; 0 if *x* ≤ *t* − *b*; linear in between | *b* = 2 (`BEDROOMS_BAND`) |
| Bathrooms | 1 if *x* ≥ *t*; 0 if *x* ≤ *t* − *b*; linear in between | *b* = 1 (`BATHROOMS_BAND`) |
| Each amenity | 1 if listed, 0 if the amenity list omits it, unknown if the ad has no amenity list | — |
| Cats, dogs | 1 if allowed, 0 if not allowed, unknown if no pet policy is stated | — |

Satisfaction functions of the personal-fit assessment (*x*: value in the listing, *t*: renter's target). Parameter values are initial values, to be tuned during validation.

</div>

With these values, a rent 10% above the budget satisfies the budget to 0.5, a listing with one bedroom fewer than the target satisfies the bedroom criterion to 0.5, and a listing half a bathroom short satisfies the bathroom criterion to 0.5.

The price-position bands are applied to the relative gap *g* = (*x* − *r*) / *r* between the asking rent *x* and the reference rent *r*.

<div id="tab:parameters">

| **Parameter** | **Value** | **Meaning** |
|:--|:--|:--|
| `NON_NEGOTIABLE_WEIGHT` | 1.0 | Weight that marks a criterion as non-negotiable. |
| `FIT_VERY_LOW` | 0.40 | Below this score the personal fit is very low. |
| `FIT_GOOD` | 0.70 | From this score the fit is good; between the two thresholds it is intermediate. |
| `IN_LINE_BAND` | 0.10 | \|*g*\| ≤ 0.10: in line with the reference; *g* < −0.10: below it. |
| `MODERATE_BAND` | 0.25 | 0.10 < *g* ≤ 0.25: moderately above; *g* > 0.25: significantly above. |
| `MIN_COMPARABLES` | 10 | Minimum number of comparable listings for the evidence to be sufficient. |

Thresholds of the recommendation rules (initial values, to be tuned during validation).

</div>

The rules are evaluated from R1 to R4 and the first one that applies is used.

<div id="tab:rules">

| **ID** | **Condition (IF)** | **Conclusion (THEN)** |
|:-------|:-------------------|:----------------------|
| R1 | A non-negotiable criterion is verifiable and *s* < 1 (veto) | Skip |
| R2 | (the evidence is sufficient AND the position is significantly above the reference) OR *F* < `FIT_VERY_LOW` | Skip |
| R3 | A non-negotiable criterion is unverifiable OR the evidence is insufficient OR the position is moderately above the reference OR *F* < `FIT_GOOD` OR *F* is undefined | Review |
| R4 | Otherwise | Shortlist |

Recommendation rules of the prototype, in order of precedence.

</div>

Two properties of the rule base follow from its order. First, an unverifiable non-negotiable criterion can never lead to Skip by itself, since R1 only applies to verifiable criteria; the listing reaches R3 and the explanation names the criterion to ask the advertiser about. Second, insufficient comparable evidence can never lead to a price-based Skip, since R2 requires sufficient evidence; in that case no price position is issued at all, and the listing is sent to Review by R3 unless R1 or a very low fit already applies. The case of an undefined score, when none of the weighted criteria can be verified, is not covered explicitly in the chapter *Main Identified Decisions*; it is treated as a doubtful case and sent to Review. Each rule branch, the satisfaction functions at the limits of their bands, and these two properties are covered by automated tests in the repository.

## Interaction with Data-driven Models

The knowledge-based component does not estimate rents itself. It obtains the price position through a narrow interface, so that the data-driven model can be developed and replaced independently. Any object that provides a method `assess(listing)` returning a `PriceAssessment` can be used as price assessor. A `PriceAssessment` contains:

- the reference asking rent, in 2019 USD per month;
- the price position, one of *below*, *in line*, *moderately above*, or *significantly above*, or no position when the evidence is insufficient;
- the number of comparable listings behind the reference, and whether the evidence is sufficient for a judgement;
- the comparable listings themselves, which the interface shows to the renter as evidence.

The position is computed from the reference with the shared bands above, so that every price assessor applies the same definition of in line and overpriced. Deciding whether the evidence is sufficient is the responsibility of the price assessor, because it is the component that knows how reliable its estimate is; the rules only act on the flag.

Until the data-driven model is integrated, the prototype uses a simple placeholder assessor. It selects the historical listings with the same number of bedrooms, a number of bathrooms within 0.5, and a floor area within 25% of the listing, in the same city; when the city provides fewer than `MIN_COMPARABLES` such listings, the search is widened to the whole state, as a coarse form of the nearby areas mentioned in the chapter *Main Identified Decisions*. The reference rent is the median asking rent of the comparables. This placeholder is to be replaced by the K-nearest-neighbour retrieval and regression estimate of the data-driven chapter, without changes to the knowledge-based component.

The two components therefore complement each other. The data-driven model answers the question that does not depend on the renter, namely how the asking rent compares with the market of the data, and reports how much evidence supports that answer. The knowledge-based component answers the question that depends on the renter, combines both answers with explicit rules, and turns the uncertainty reported by the model into a Review rather than an unsupported Skip.

# Testing Use Cases

This chapter tests the prototype on five use cases. Each one exercises a different path through the assessment of the chapter *Main Identified Decisions*: a listing worth pursuing, a listing that omits information the renter needs, an overpriced listing, a listing that fails a non-negotiable criterion, and a listing for which the data offer too little evidence. Two use cases also follow the renter's second decision (D2) through one of its feedback loops: asking the advertiser and assessing the listing again (UC2), and revising the preferences (UC4). Together, the eight assessments trigger all four recommendation rules.

The listings are realistic advertisements entered by hand, placed in cities with different levels of evidence. The price assessor is fitted on all prepared listings, as in the interface, and every assessment goes through the same entry point as the interface. The inputs are defined once in the repository and are available as presets in the interface, so each use case can be reproduced in a few seconds; a script regenerates the outputs reported below, and an automated test checks that every assessment still gives the documented class.

In all use cases, the actor is a prospective renter who has found the listing on a portal and has not yet contacted the advertiser. Every price is a reference in USD of 2018–2019 (the chapter *Description of the Domain of Application*).

## Use Case 1: A Good Listing at a Fair Rent

**Goal:** decide whether a listing that looks suitable is worth a viewing.

**Actor:** a couple looking for a two-bedroom apartment in Houston, Texas.

**Initial conditions:** the advertisement gives a complete amenity list and a pet policy. Houston has many prepared listings, so the comparable evidence is local.

**Input data:** a two-bedroom, two-bathroom apartment of 950 square feet at 1,200 USD per month, with parking, a pool, and a gym; cats and dogs allowed. Preferences: budget 1,400 USD (weight 0.8), floor area 900 square feet (0.5), two bedrooms (non-negotiable), 1.5 bathrooms (0.3), parking (0.6), and a pool (0.3).

**Steps:**
1. The renter enters the listing and the preferences.
1. The IDSS assesses the price position and the personal fit, and applies the recommendation rules.
1. The renter reads the recommendation, its reasons, and the comparable listings, and decides what to do.

**Expected output:** Shortlist, since the listing satisfies every criterion and its rent is close to the market.

**Actual output:** Shortlist (rule R4). The personal fit is 1.00. The reference asking rent is 1,193 USD, so the asking rent is 1% above it and in line with the market, based on ten comparable two-bedroom listings in Houston of 920 to 978 square feet. The prognosis offers to pursue the listing or to set it aside.

**Assessment:** the system behaved as expected. The comparable listings ask between 796 and 1,659 USD, with a median of 1,007 USD, so the reference of Ridge is not their median; the interface states this, and the renter can still see that the asking rent lies within the range of similar apartments.

## Use Case 2: Unstated Pet Policy

**Goal:** decide what to do with an attractive listing that does not say whether dogs are allowed.

**Actor:** a renter with a dog, looking for a one-bedroom apartment in Denver, Colorado.

**Initial conditions:** the advertisement lists its amenities but gives no pet policy, as 55% of the prepared listings do (the chapter *Data Pre-processing Summary*).

**Input data:** a one-bedroom, one-bathroom apartment of 700 square feet at 1,450 USD per month, with a gym, parking, and an in-unit washer and dryer; pet policy not stated. Preferences: budget 1,600 USD (weight 0.7), floor area 650 square feet (0.4), one bedroom (0.6), washer and dryer (0.5), and dogs allowed (non-negotiable).

**Steps:**
1. The renter enters the listing, leaving the pet policy as not stated, and the preferences.
1. The IDSS assesses the listing and explains its recommendation.
1. Following the prognosis, the renter asks the advertiser about dogs and enters the answer.
1. The IDSS assesses the listing again, once for each possible answer.

**Expected output:** Review at first, because a non-negotiable criterion cannot be verified; then Shortlist if dogs are allowed, and Skip if they are not.

**Actual output:** the first assessment gives Review (rule R3). The personal fit of the verifiable criteria is 1.00 and the asking rent is 3% above the reference of 1,413 USD, so the only reason is the unverifiable pet policy, which the explanation names as the question to ask. The prognosis offers three options: pursue, ask the advertiser and assess again, or set aside. When the advertiser allows dogs, the new assessment gives Shortlist (R4). When dogs are not allowed, it gives Skip (R1), with the failed criterion named as the reason.

**Assessment:** the system behaved as expected. The missing pet policy is neither treated as a refusal, which would have discarded a suitable apartment, nor as an acceptance, which would have hidden a real risk. In the last step the personal fit is still 0.69, an intermediate score, but the veto applies whatever the score, as required for a non-negotiable criterion.

## Use Case 3: A Good Fit Far Above the Market

**Goal:** decide whether to pursue a listing that matches the preferences but may be overpriced.

**Actor:** a renter with a high budget, looking for a one-bedroom apartment in Boston, Massachusetts.

**Initial conditions:** Boston has many prepared listings, so the comparable evidence is local and close to the listing.

**Input data:** a one-bedroom, one-bathroom apartment of 650 square feet at 3,800 USD per month, with a gym, an elevator, and a doorman; cats allowed, dogs not allowed. Preferences: budget 4,000 USD (weight 0.6), floor area 600 square feet (0.4), one bedroom (0.5), and a gym (0.4).

**Steps:**
1. The renter enters the listing and the preferences.
1. The IDSS assesses the listing and explains its recommendation.
1. The renter compares the asking rent with the comparable listings.

**Expected output:** Skip on the price, although the personal fit is good.

**Actual output:** Skip (rule R2). The personal fit is 1.00, since the rent is within the renter's budget. The reference asking rent is 2,348 USD, so the asking rent is 62% above it, beyond the band of 49% that separates a significantly-above position. The ten comparable listings are one-bedroom apartments of 640 to 660 square feet in Boston, asking between 1,650 and 3,145 USD.

**Assessment:** the system behaved as expected, and the case shows why the price assessment does not depend on the preferences: a renter who can afford the rent may still be paying far more than similar apartments ask. The evidence is verifiable, since even the most expensive comparable listing asks 655 USD less. The renter may still override the Skip if the doorman or the building justify the difference, which the data do not describe.

## Use Case 4: A Non-negotiable Budget

**Goal:** decide what to do with a listing slightly above a budget declared non-negotiable, and see the effect of revising the preferences.

**Actor:** a renter looking for a two-bedroom apartment in San Diego, California.

**Initial conditions:** the renter first declares the budget non-negotiable, then reconsiders after seeing the result.

**Input data:** a two-bedroom, two-bathroom apartment of 1,000 square feet at 2,600 USD per month, with parking and a washer and dryer; cats and dogs allowed. Preferences: budget 2,200 USD (non-negotiable), floor area 900 square feet (weight 0.5), two bedrooms (0.8), one bathroom (0.3), and a washer and dryer (0.7). In the second step, the weight of the budget is lowered to 0.8.

**Steps:**
1. The renter enters the listing and the preferences.
1. The IDSS assesses the listing and explains its recommendation.
1. The renter revises the weight of the budget (D1 again).
1. The IDSS assesses the listing again.

**Expected output:** Skip while the budget is non-negotiable; a recommendation that depends on the other criteria once it is not.

**Actual output:** the first assessment gives Skip (rule R1): the rent is 18% above the budget, so the budget is satisfied only to 0.09 and the veto applies. The rent is 1% above the reference of 2,583 USD, in line with the market, and the prognosis offers to revise the preferences. With a budget weight of 0.8, the second assessment gives Shortlist (R4), with a personal fit of 0.77; the explanation still names the budget as the criterion that limited the score.

**Assessment:** the system behaved as designed, and the case shows the two modes of the knowledge base. As a non-negotiable criterion, the budget cannot be compensated; as a weighted one, it can, and the strong performance of the listing on the other criteria lifts the fit above the threshold of a good fit. This compensation is the purpose of the Weighted Sum Model, but it also means that a single change of weight moves the listing from Skip to Shortlist although the rent remains 400 USD above the stated budget. The explanation makes the shortfall visible, but a renter reading only the class could miss it. Intermediate options, such as a small tolerance on non-negotiable criteria, are discussed in the chapter *Future Work and Improvements*.

## Use Case 5: Insufficient Comparable Evidence

**Goal:** decide whether to pursue an unusual listing whose price cannot be compared reliably.

**Actor:** a family looking for a four-bedroom apartment in Hoboken, New Jersey.

**Initial conditions:** Hoboken has enough prepared listings to supply comparables, but none of them has more than two bedrooms.

**Input data:** a four-bedroom apartment with 2.5 bathrooms and 2,000 square feet at 7,900 USD per month, with parking, a washer and dryer, and a dishwasher; cats and dogs allowed. Preferences: budget 8,000 USD (weight 0.7), floor area 1,800 square feet (0.5), four bedrooms (non-negotiable), and two bathrooms (0.4).

**Steps:**
1. The renter enters the listing and the preferences.
1. The IDSS assesses the listing and explains its recommendation.
1. The renter reads why no price judgement is made.

**Expected output:** Review, without a price-based Skip, since the comparable listings do not resemble the apartment.

**Actual output:** Review (rule R3). The personal fit is 1.00. The ten comparable listings found in Hoboken are two-bedroom apartments of 1,085 to 1,215 square feet; their mean distance to the listing is 3.67, above the maximum of 1.69, so the evidence is insufficient and no price position is issued. The reference of 4,415 USD, which would place the asking rent 79% above it, is shown only as indicative.

**Assessment:** the system behaved as expected. With a gap of 79%, a price judgement would have given Skip, but it would have rested on apartments half the size of the listing and on a reference extrapolated far from the data. The system instead reports that it cannot judge the price, which protects opportunity preservation and leaves the renter to check the rent by other means, for instance against other large apartments in the area.

## Use Case Comparison

All eight assessments produced the expected class, and each recommendation rule was triggered at least once: R1 by two failed non-negotiable criteria, R2 by a price far above the market, R3 by an unverifiable criterion and by insufficient evidence, and R4 by listings with a good fit and a fair rent.

<div id="tab:usecases">

| **Use case** | **Decision supported** | **Main input** | **Outcome (rule)** |
|:--|:--|:--|:--|
| UC1 | Pursue a suitable listing | Two-bedroom in Houston, 1% above the reference, all criteria met | Shortlist (R4) |
| UC2 | Ask the advertiser, then decide | One-bedroom in Denver; required dogs, pet policy not stated | Review (R3); after asking: Shortlist (R4) or Skip (R1) |
| UC3 | Set aside an overpriced listing | One-bedroom in Boston, 62% above the reference, fit 1.00 | Skip (R2) |
| UC4 | Revise the preferences | Two-bedroom in San Diego, 18% over a non-negotiable budget | Skip (R1); with budget weight 0.8: Shortlist (R4) |
| UC5 | Decide without a price judgement | Four-bedroom in Hoboken, unlike its comparables | Review (R3) |

Summary of the use cases tested.

</div>

The use cases confirm the two properties that protect opportunity preservation: an unverifiable non-negotiable criterion leads to Review (UC2), and a large price gap without sufficient evidence does not lead to Skip (UC5). They also show the limit discussed in UC4: when a criterion is weighted rather than non-negotiable, a strong performance on the other criteria can compensate a large shortfall on it, and the renter has to read the explanation, not only the class.

# Global Evaluation of the IDSS and Conclusions

This chapter evaluates the complete prototype: the price assessment of the chapter *Data-driven IDSS Models*, the knowledge-based component of the chapter *Model-driven IDSS Techniques*, and the interface that connects them to the renter. It brings together the validation results and the use cases, and assesses them against the objectives set in the chapter *Description of the Domain of Application*.

## System Performance

**Functional correctness.** The prototype implements the assessment of the chapter *Main Identified Decisions* end to end: from the listing and the preferences entered in the interface, it computes the price position, the personal fit, the recommendation, and the prognosis through a single entry point. The interface contains no decision logic of its own, and the validation scripts call the same code as the interface, so the validation results describe the behaviour that the renter sees. The repository contains 49 automated tests. They check every satisfaction function at the limits of its tolerance band, the Weighted Sum Model, the veto, every recommendation rule, the prognosis rules, and the two safety properties of the rule base: an unverifiable non-negotiable criterion leads to Review and not to Skip, and insufficient comparable evidence never leads to a price-based Skip. All tests pass.

In the five use cases of the chapter *Testing Use Cases*, which trigger all four recommendation rules and both feedback loops of the second decision, the eight assessments produced the expected class.

**Response time.** The price models are fitted once, when the interface starts: loading the 87,452 prepared listings and fitting Ridge and the KNN standardisation take less than one second. Assessing a listing then takes about 8 ms (median over 200 listings, 95th percentile 9 ms), measured on a standard laptop. The result is therefore available immediately, and the renter can revise the preferences and see the new recommendation without waiting.

**Quality of the price assessment.** On the test set of December 2019, which was not used for any choice, the reference asking rent of Ridge has a mean absolute percentage error of 17.9% and a median absolute percentage error of 14.2%, against 26.7% and 19.9% for the naive baseline. The evidence is sufficient for a price judgement for 86.8% of the test listings, and the calibrated bands reproduce on the test set the distribution of price positions targeted on the validation period. The reference is accurate enough to separate clearly overpriced listings from ordinary ones, but not to judge small differences in value: half of the asking rents deviate from their reference by more than 14%.

**Quality of the recommendations.** The correctness of a recommendation cannot be measured directly, because no listing in the data comes with a known correct class for a given renter. The recommendations were therefore evaluated through their behaviour on a documented population of simulated renters. On the test set, the simulated renters receive a Shortlist in 28.7% of the assessments, a Review in 41.8%, and a Skip in 29.5%. Every Skip rests on firm evidence: 22.2% of the assessments come from a failed non-negotiable criterion (R1) and 7.3% from a significantly-above price or a very low fit (R2). The recommendations are also stable: moving any knowledge-based parameter to an adjacent value changes the class of at most 4.5% of the assessments.

**Usability.** The interface gathers on one page the listing, the preferences, and the result: the recommendation, its reasons, the personal fit with the satisfaction of each criterion, the price position with the comparable listings, and the consequences of each option. Example presets allow the three classes to be demonstrated in a few seconds. The usability of the interface has not been evaluated with real renters; it is discussed with the limitations below.

## Achievement of Objectives

The table below reviews the three decision objectives, together with two requirements that run through the design: an explainable recommendation that leaves the decision with the renter, and price references interpreted within the period of the data.

<div id="tab:objectives">

| **Objective** | **Status** | **Evidence** |
|:--|:--|:--|
| Financial protection (U1) | Partially achieved | Non-negotiable criteria act as a veto and the personal fit penalises partial shortfalls. Clearly overpriced listings are detected with sufficient evidence (6.7% of the test listings with sufficient evidence are significantly above their reference), but the price judgement cannot detect overpricing below the width of the bands. |
| Opportunity preservation (U2) | Achieved within the design | Skip is issued only by R1 and R2. Unstated criteria are excluded from the score instead of being counted as failed, an unverifiable non-negotiable criterion leads to Review, and insufficient evidence never leads to a price-based Skip; both properties are covered by tests. The demanding second band limits price-based Skips. |
| Search effort (U3) | Achieved on the simulated population | 41.8% of the test assessments end in Review, below the limit of 50%, so 58.2% receive a firm Shortlist or Skip. The share depends on the renters' preferences and has not been measured with real renters. |
| Explainable support, decision left to the renter | Achieved | Every recommendation states the rule that decided it, the criteria that limited the score or could not be verified, the gap to the reference, and the comparable listings used. The prognosis states the consequences of each option, and the renter remains free to override the class. |
| References interpreted within the data period | Achieved; current market out of scope | Every price is presented as a 2018–2019 asking-rent reference. The reference under-estimates the most recent listings by about 4% (temporal drift), and no claim is made about current rents. |

Achievement of the objectives of the RentWise IDSS.

</div>

Financial protection is the objective least fully met, and the limit comes from the data rather than from the reasoning: floor area, bedrooms, bathrooms, and location explain the asking rent only in part, so a reference built from them cannot distinguish a fair rent from one that is 10% too high. The system responds to this limit as the objectives require, by widening the bands rather than skipping ordinary listings on weak evidence.

## Strengths and Limitations

**Strengths.**

- **Separation of data and knowledge.** The data-driven price assessment and the knowledge-based reasoning communicate through a narrow interface. Each can be validated and replaced independently, and every parameter of the system is kept in one configuration.
- **Transparent reasoning.** The personal fit is a weighted mean that the renter can recompute, the rules are few and ordered, and the explanation names the rule that decided the class.
- **Honest treatment of uncertainty.** Missing information is neither counted as satisfied nor as failed, a price judgement is withheld when the comparable listings do not resemble the apartment, and every doubtful case is sent to Review.
- **Sound validation.** Models and parameters were chosen on a validation period and evaluated once on a later test period, with safeguards against leakage; every reported number is regenerated by the scripts of the repository.
- **Responsive prototype.** An assessment takes milliseconds, so the renter can explore different preferences interactively.

**Limitations.**

- **Historical, single-portal data.** The reference describes asking rents of one portal in a few months of 2018 and 2019, and lags behind rising rents.
- **Coarse location and price judgement.** Location is matched at city or state level, and the bands that separate the price positions are wide; small differences in value are not detected.
- **Knowledge-based parameters validated for stability only.** The tolerance bands and fit thresholds were checked on simulated renters, one parameter at a time; they are not validated against real decisions.
- **No evaluation with real renters.** Neither the quality of the recommendations nor the usability of the interface has been measured with users.
- **Limited criteria.** The preferences are restricted to the attributes recorded in the listings; aspects that matter to renters, such as the neighbourhood, the commute, or the lease terms, remain outside the assessment.

## Conclusions

RentWise shows that a renter's screening decision can be supported by combining a data-driven price assessment with an explicit knowledge-based component. The data-driven part provides a reference asking rent that is clearly more accurate than simple local medians, together with real comparable listings that make the price judgement verifiable. The knowledge-based part turns the renter's weighted preferences, the veto of non-negotiable criteria, and the reliability of the evidence into a Shortlist, Review, or Skip recommendation, with reasons and the expected consequences of each option.

The main lesson of the project is that the reliability of the evidence matters as much as its accuracy. The available attributes explain the asking rent only in part, and many listings omit information that the renter needs. The system was therefore designed to say when it does not know: it withholds the price judgement when the comparables do not resemble the apartment, excludes unstated criteria from the score, and reserves Skip for firm evidence. This makes the recommendations more cautious, but each of them can be traced to its reasons.

Within the limits of historical data and simulated renters, the prototype meets its objectives of opportunity preservation, search effort, and explainability, and partially meets financial protection. Its recommendations remain a support to the renter, who keeps the final decision on every listing.

# Future Work and Improvements

The limitations above point to the following improvements, ordered from the data to the user.

- **Current and broader data.** Collecting recent listings from several portals and refitting the models periodically would remove the temporal drift and allow the reference to describe the current market, which the present data cannot do.
- **Finer location.** Geocoded addresses or neighbourhood identifiers would allow comparable listings to be searched by distance instead of by city or state, implementing the "nearby areas" of the chapter *Main Identified Decisions* and improving the evidence outside large cities.
- **A price model that reports its own uncertainty.** The maximum-distance criterion flags unusual listings but does not track the error of the reference. A model that estimates a prediction interval, such as quantile regression, would let the evidence check and the price bands depend on the uncertainty of each individual reference, and could narrow the bands where the reference is precise.
- **Richer listing information.** The free-text description of the advertisements, not used in this prototype, could provide amenities and pet policies that the structured fields omit, reducing the number of unverifiable criteria and of Reviews.
- **Evaluation with real renters.** A user study would measure whether the recommendations match the renters' own judgement and whether the explanations are understood. The decisions collected could then be used to calibrate the fit thresholds and tolerance bands against real choices instead of simulated renters, and to run a global sensitivity analysis that captures interactions between parameters.
- **Better preference elicitation.** Weights are currently stated directly. Structured methods such as swing weighting or pairwise comparisons could help renters express consistent weights, and a small tolerance on non-negotiable criteria could be offered as an option for renters who do not want a one-dollar excess to trigger a veto.
- **Interface and deployment.** Importing a listing from its URL, assessing and ranking several listings at once, and saving the renter's preferences would bring the prototype closer to real use. A deployed version would also need to handle the renters' personal preferences with appropriate privacy safeguards.

# Project Planning: Gantt Diagram

\[Explain the project phases, milestones, dependencies, and how the work was planned. Adapt the dates and tasks below.\]

<figure id="fig:gantt">
<div class="ganttchart">
<p><span>1</span><span>10</span><br />
<br />
<br />
<br />
<br />
<br />
<br />
<br />
<br />
<br />
<br />
<br />
</p>
</div>
<figcaption>Illustrative Gantt diagram. Update the timeline to reflect the team’s actual plan and execution.</figcaption>
</figure>

# Tasks Assignment and Team Responsibilities

\[Describe how responsibilities were distributed, how the team coordinated work, and how integration and review were handled.\]

<div id="tab:responsibilities">

| **Team member** | **Role** | **Assigned tasks and responsibilities** |
|:----------------|:---------|:----------------------------------------|
| **Team member** | **Role** | **Assigned tasks and responsibilities** |
|                 | \[Role\] | \[Tasks\]                               |
|                 | \[Role\] | \[Tasks\]                               |
|                 | \[Role\] | \[Tasks\]                               |
|                 | \[Role\] | \[Tasks\]                               |
|                 | \[Role\] | \[Tasks\]                               |

Task assignment and responsibilities.

</div>

# Team Time Sheet

\[Record the hours devoted by each team member to each task. Ensure the totals are consistent with the team’s accounting.\]

<div id="tab:timesheet">

| **Task**                  | **M1** | **M2** | **M3** | **M4** | **M5** |
|:--------------------------|:-------|:-------|:-------|:-------|:-------|
| **Task**                  | **M1** | **M2** | **M3** | **M4** | **M5** |
| Domain analysis           |        |        |        |        |        |
| Data collection           |        |        |        |        |        |
| Preprocessing             |        |        |        |        |        |
| Model development         |        |        |        |        |        |
| Knowledge component       |        |        |        |        |        |
| Interface and integration |        |        |        |        |        |
| Testing and evaluation    |        |        |        |        |        |
| Documentation and demo    |        |        |        |        |        |
| **Total hours**           |        |        |        |        |        |

Hours devoted by each team member to each task. Adapt the number of member columns to your team.

</div>

## Global Accounting per Team Member

<div id="tab:hours">

| **Team member** | **Total hours** |
|:----------------|:---------------:|
|                 |    \[Hours\]    |
|                 |    \[Hours\]    |
|                 |    \[Hours\]    |
|                 |    \[Hours\]    |
|                 |    \[Hours\]    |

Total hours per team member.

</div>

<div class="thebibliography">

99

\[Author or organization\], *\[Title of dataset, paper, documentation, or website\]*, \[Publisher / venue\], \[Year\]. Available: <a href="[URL]" class="uri">[URL]</a>. Accessed: \[date\].

\[Author\], “\[Title of article\],” *\[Journal or conference\]*, vol. \[x\], no. \[y\], pp. \[xx–yy\], \[year\].

</div>

# Additional Figures and Tables

\[Add supplementary plots, detailed metrics, screenshots, or tables that support the report but are not essential to the main narrative.\]

# Implementation Details

\[Add technical details, selected code excerpts, configuration information, or links to the project repository. Do not include large source files in the report; deliver source code in the required Source folder.\]

# README and Deliverable Structure

\[Briefly describe the contents of the final ZIP package and how to run the prototype/demo.\]
