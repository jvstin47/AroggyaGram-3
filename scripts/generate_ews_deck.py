import sys
import os
import pptx
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

def build_presentation():
    template_path = 'Sample/6e20945b-44ce-4816-8799-e129d87e2462.pptx'
    output_path = 'AroggyaGram_Early_Warning_System.pptx'
    
    if not os.path.exists(template_path):
        print(f"Error: {template_path} not found!")
        sys.exit(1)
        
    prs = pptx.Presentation(template_path)
    print(f"Loaded template with {len(prs.slides)} slides.")
    
    # Palette
    PURPLE = RGBColor(0x33, 0x16, 0x56)
    DARK_TEAL = RGBColor(0x00, 0x54, 0x48)
    TEXT_DARK = RGBColor(0x1E, 0x29, 0x3B)
    TEXT_MUTED = RGBColor(0x47, 0x55, 0x69)
    BG_CARD = RGBColor(0xF8, 0xFA, 0xFC)
    BORDER_LIGHT = RGBColor(0xCB, 0xD5, 0xE1)
    WHITE = RGBColor(0xFF, 0xFF, 0xFF)
    CRIMSON = RGBColor(0xDC, 0x26, 0x26)
    EMERALD = RGBColor(0x05, 0x96, 0x69)
    AMBER = RGBColor(0xD9, 0x77, 0x06)
    BLUE = RGBColor(0x25, 0x63, 0xEB)
    
    # 1. Delete slide index 1 (the GUIDELINES slide which specifically says "(Delete this slide before final submission. )")
    rId = prs.slides._sldIdLst[1].rId
    prs.part.drop_rel(rId)
    del prs.slides._sldIdLst[1]
    print(f"Removed GUIDELINES slide. Total slides now: {len(prs.slides)} (Numbered 1 through 9).")

    # Helper function to clear existing prompt text from a shape
    def clear_shape_text(shape):
        if shape.has_text_frame:
            shape.text_frame.text = ""

    # Helper to add styled card
    def add_card(slide, left, top, width, height, bg_color=BG_CARD, border_color=BORDER_LIGHT, border_width=1.5):
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = bg_color
        card.line.color.rgb = border_color
        card.line.width = Pt(border_width)
        return card

    # Common layout bounds below banner:
    SUBHEADER_TOP = Inches(3.08)
    SUBHEADER_HEIGHT = Inches(0.65)
    CONTENT_TOP = Inches(3.85)
    CONTENT_HEIGHT = Inches(5.35)
    LEFT_MARGIN = Inches(1.5)
    TOTAL_WIDTH = Inches(17.0)

    # =========================================================================
    # SLIDE 1: Team Registration & Cover Slide (Slide 1)
    # =========================================================================
    s1 = prs.slides[0]
    for s in s1.shapes:
        if s.name == 'Google Shape;94;p1':
            for sub in s.shapes:
                if sub.name == 'Google Shape;96;p1' and sub.has_text_frame:
                    sub.text_frame.text = "Team AroggyaGram"
                    for p in sub.text_frame.paragraphs:
                        p.alignment = PP_ALIGN.CENTER
                        for r in p.runs:
                            r.font.name = "Lora"
                            r.font.size = Pt(36)
                            r.font.bold = True
                            r.font.color.rgb = RGBColor(0, 0, 0)
        elif s.name == 'Google Shape;92;p1' and s.has_text_frame:
            tf = s.text_frame
            tf.text = ""
            
            p0 = tf.paragraphs[0]
            p0.text = "Problem Statement 1: AI-Based Early Warning System for Patient Health Deterioration"
            p0.font.name = "Lora"
            p0.font.size = Pt(21)
            p0.font.bold = True
            p0.font.color.rgb = PURPLE
            p0.space_after = Pt(12)
            
            p_sub = tf.add_paragraph()
            p_sub.text = "AI Conclave Hackathon 2026 • Healthcare & Deep Tech Track"
            p_sub.font.name = "Petrona"
            p_sub.font.size = Pt(16)
            p_sub.font.bold = True
            p_sub.font.color.rgb = DARK_TEAL
            p_sub.space_after = Pt(18)

            details = [
                ("Team Leader Name:", "Justin Joe Mathew"),
                ("Team Leader Mobile Number:", "+91 95391 41210"),
                ("Team Leader Email:", "justin.ajce@gmail.com"),
                ("No. of Team Members:", "4"),
                ("Mentor Name (if any):", "Faculty & Clinical Advisory Board"),
                ("Team Members Details:", "1. Justin Joe Mathew [Lead]  •  2. Krishnajith H  •  3. Jerin Jomy  •  4. Joel Binoy"),
                ("College Name:", "Amal Jyothi College of Engineering")
            ]
            for label, val in details:
                p = tf.add_paragraph()
                p.space_after = Pt(7)
                r_lbl = p.add_run()
                r_lbl.text = f"{label} "
                r_lbl.font.name = "Quattrocento"
                r_lbl.font.size = Pt(17.5)
                r_lbl.font.bold = True
                r_lbl.font.color.rgb = RGBColor(0, 0, 0)

                r_val = p.add_run()
                r_val.text = val
                r_val.font.name = "Petrona"
                r_val.font.size = Pt(17.5)
                r_val.font.bold = False
                r_val.font.color.rgb = TEXT_DARK

    print("Slide 1 configured.")

    # =========================================================================
    # SLIDE 2 (Original Slide 3): Domain and Problem Statement
    # =========================================================================
    s2 = prs.slides[1]
    for s in s2.shapes:
        if s.name == 'Google Shape;124;p2':
            clear_shape_text(s)

    top_box = s2.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, SUBHEADER_HEIGHT)
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "DOMAIN: Clinical Healthcare AI  •  In-Hospital Vital Monitoring  •  Clinical Decision Support (CDSS)"
    p.font.name = "Petrona"
    p.font.size = Pt(14)
    p.font.bold = True
    p.font.color.rgb = PURPLE
    
    p2 = tf.add_paragraph()
    p2.text = "Problem Statement 1: Continuous manual monitoring in multi-bed hospital wards fails to catch early physiological decompensation, resulting in delayed clinical interventions and preventable deaths."
    p2.font.name = "Quattrocento"
    p2.font.size = Pt(13.5)
    p2.font.color.rgb = TEXT_DARK

    card_w = Inches(5.35)
    card_h = CONTENT_HEIGHT
    gap = Inches(0.45)
    start_x = LEFT_MARGIN

    problems = [
        ("🚨 SILENT ONSET OF COLLAPSE", CRIMSON, [
            ("Predictable Deterioration:", "Over 70% of in-hospital cardiac arrests, septic shock, and respiratory failure events exhibit progressive physiological vital decline 6 to 24 hours prior."),
            ("Invisible Trajectories:", "Subtle multi-vital shifts (tachycardia with widening pulse pressure, mild tachypnea) are imperceptible in casual observation until acute collapse."),
            ("Clinical Consequence:", "Delayed ICU transfers result in 35-50% higher in-hospital mortality compared to timely, proactive interventions.")
        ]),
        ("⏳ CRITICAL MONITORING LAG", AMBER, [
            ("Overworked Nursing Staff:", "General ward nurse-to-patient ratios range from 1:10 to 1:25, making continuous manual bedside surveillance impossible."),
            ("Spot-Check Blind Spots:", "Vitals are logged manually only every 4 to 8 hours. Patients decompensate unmonitored between nursing rounds."),
            ("Transcription Latency:", "Manual paper charting introduces a 30 to 90-minute lag before ward physicians ever view abnormal readings.")
        ]),
        ("⚠️ ALARM FATIGUE & DATA SILOS", BLUE, [
            ("High False-Alarm Rates:", "Traditional isolated threshold monitors generate up to 350 alarms/bed/day; 85-90% are clinically non-actionable nuisance alarms."),
            ("Alarm Desensitization:", "Clinicians suffer severe sensory fatigue, leading to delayed responses or dangerous disabling of bedside alerts."),
            ("Isolated Data Streams:", "Heart Rate, SpO₂, Blood Pressure, and Temperature exist in separate hardware silos without unified multivariate trend analysis.")
        ])
    ]

    for i, (title, color, bullets) in enumerate(problems):
        cx = start_x + i * (card_w + gap)
        add_card(s2, cx, CONTENT_TOP, card_w, card_h, WHITE, color, 2.0)
        
        tb = s2.shapes.add_textbox(cx + Inches(0.2), CONTENT_TOP + Inches(0.18), card_w - Inches(0.4), card_h - Inches(0.35))
        ctf = tb.text_frame
        ctf.word_wrap = True
        
        hp = ctf.paragraphs[0]
        hp.text = title
        hp.font.name = "Lora"
        hp.font.size = Pt(16.5)
        hp.font.bold = True
        hp.font.color.rgb = color
        hp.space_after = Pt(12)
        
        for b_title, b_desc in bullets:
            bp = ctf.add_paragraph()
            bp.space_after = Pt(9)
            r1 = bp.add_run()
            r1.text = f"• {b_title} "
            r1.font.name = "Petrona"
            r1.font.size = Pt(13)
            r1.font.bold = True
            r1.font.color.rgb = TEXT_DARK
            
            r2 = bp.add_run()
            r2.text = b_desc
            r2.font.name = "Petrona"
            r2.font.size = Pt(12)
            r2.font.color.rgb = TEXT_MUTED

    print("Slide 2 (Problem Statement) configured.")

    # =========================================================================
    # SLIDE 3 (Original Slide 4): Idea / Proposed Solution
    # =========================================================================
    s3 = prs.slides[2]
    for s in s3.shapes:
        if s.name == 'Google Shape;142;p3':
            clear_shape_text(s)

    top_box = s3.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, SUBHEADER_HEIGHT)
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "CORE CONCEPT: AroggyaGram-EWS (Intelligent Ward Surveillance & Explainable Early Warning System)"
    p.font.name = "Lora"
    p.font.size = Pt(15.5)
    p.font.bold = True
    p.font.color.rgb = PURPLE
    
    p2 = tf.add_paragraph()
    p2.text = "An end-to-end clinical platform that continuously ingests multi-stream IoT vitals, analyzes temporal degradation patterns via a hybrid AI engine, and delivers interpretable risk alerts 4 to 6 hours before decompensation."
    p2.font.name = "Petrona"
    p2.font.size = Pt(13.5)
    p2.font.color.rgb = TEXT_DARK

    pillars = [
        ("1. REAL-TIME VITAL TELEMETRY", DARK_TEAL, [
            ("Continuous Multi-Stream IoT:", "Ingests 5 core physiological vitals: Heart Rate (HR), SpO₂, Systolic/Diastolic BP, Respiration Rate (RR), and Temperature, plus AVPU consciousness."),
            ("Edge Signal Quality Index (SQI):", "Embedded Kalman filtering and artifact rejection distinguish motion/sensor detachment from true physiological drops."),
            ("High-Frequency Sliding Windows:", "Aggregates raw telemetry into 5-minute and 15-minute rolling statistics with zero data loss.")
        ]),
        ("2. HYBRID AI PREDICTION ENGINE", PURPLE, [
            ("Dual-Architecture Synergy:", "Pairs a deterministic clinical safety baseline (NEWS2 / MEWS) with a Deep Bi-LSTM + XGBoost time-series deterioration predictor."),
            ("Dynamic Trajectory Modeling:", "Evaluates parameter velocity (rate of change over time) and multi-vital cross-correlations, not just isolated static thresholds."),
            ("Deterioration Risk Index (DRI):", "Generates a calibrated 0-100 score predicting 6-hour patient decompensation risk with >92% sensitivity.")
        ]),
        ("3. EXPLAINABLE AI & TIMELY ALERTS", BLUE, [
            ("Transparent Feature Attribution:", "Embedded SHAP (Shapley Additive Explanations) breaks down top contributing vitals on the clinician screen (e.g., 'HR +24 bpm & SpO₂ -4%')."),
            ("Central Ward Matrix Dashboard:", "Color-coded bed tiles (Green: Stable, Yellow: Watch, Orange: High Risk, Red: Critical Emergency) for instant nurse prioritization."),
            ("Automated Rapid Response (RRT):", "Zero-latency push notifications to duty nurse mobile devices and automated Rapid Response Team paging.")
        ])
    ]

    for i, (title, color, bullets) in enumerate(pillars):
        cx = start_x + i * (card_w + gap)
        add_card(s3, cx, CONTENT_TOP, card_w, card_h, WHITE, color, 2.0)
        
        tb = s3.shapes.add_textbox(cx + Inches(0.2), CONTENT_TOP + Inches(0.18), card_w - Inches(0.4), card_h - Inches(0.35))
        ctf = tb.text_frame
        ctf.word_wrap = True
        
        hp = ctf.paragraphs[0]
        hp.text = title
        hp.font.name = "Lora"
        hp.font.size = Pt(16.5)
        hp.font.bold = True
        hp.font.color.rgb = color
        hp.space_after = Pt(12)
        
        for b_title, b_desc in bullets:
            bp = ctf.add_paragraph()
            bp.space_after = Pt(9)
            r1 = bp.add_run()
            r1.text = f"• {b_title} "
            r1.font.name = "Petrona"
            r1.font.size = Pt(13)
            r1.font.bold = True
            r1.font.color.rgb = TEXT_DARK
            
            r2 = bp.add_run()
            r2.text = b_desc
            r2.font.name = "Petrona"
            r2.font.size = Pt(12)
            r2.font.color.rgb = TEXT_MUTED

    print("Slide 3 (Proposed Solution) configured.")

    # =========================================================================
    # SLIDE 4 (Original Slide 5): Existing Vs Proposed System
    # =========================================================================
    s4 = prs.slides[3]
    for s in s4.shapes:
        if s.name == 'Google Shape;160;p4':
            clear_shape_text(s)

    top_box = s4.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, Inches(0.55))
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "COMPARATIVE ANALYSIS: Traditional Ward Monitoring vs. AroggyaGram-EWS"
    p.font.name = "Lora"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = PURPLE

    # 6-Row Comparison Table
    table_shape = s4.shapes.add_table(7, 3, LEFT_MARGIN, Inches(3.7), TOTAL_WIDTH, Inches(5.5))
    table = table_shape.table
    table.columns[0].width = Inches(3.8)
    table.columns[1].width = Inches(6.6)
    table.columns[2].width = Inches(6.6)

    headers = ["Evaluation Dimension", "Current System (Manual / Static Scoring)", "Proposed AroggyaGram-EWS Platform"]
    for col_idx, h in enumerate(headers):
        cell = table.cell(0, col_idx)
        cell.fill.solid()
        cell.fill.fore_color.rgb = PURPLE
        p = cell.text_frame.paragraphs[0]
        p.text = h
        p.font.name = "Lora"
        p.font.size = Pt(14.5)
        p.font.bold = True
        p.font.color.rgb = WHITE
        p.alignment = PP_ALIGN.CENTER

    comparison_data = [
        ("Monitoring Frequency", "Manual spot-checks every 4–8 hours; periodic and prone to delayed human observation.", "Continuous real-time IoT vital telemetry (1–5 min rolling windows) with zero blind spots."),
        ("Risk Scoring Model", "Static threshold calculation (NEWS2/MEWS paper charts) evaluating isolated point-in-time numbers.", "Dynamic multivariate AI model evaluating trajectories, rate of change, and cross-vital correlations."),
        ("Warning Lead Time", "Reactive detection: alerts trigger only 15–30 minutes before overt cardiac arrest or code blue.", "Proactive early warning: predicts physiological collapse 4 to 6 hours before critical event."),
        ("Alarm Precision & Fatigue", "High false-alarm rate (>85%); raw threshold beeps cause severe nurse desensitization and fatigue.", "Contextual multi-vital filtering and SQI artifact rejection reduce false alarms by over 65%."),
        ("Explainability & Trust", "Opaque raw scores without causal breakdown; clinicians cannot determine underlying physiological driver.", "100% Explainable AI (SHAP attributions): visually pinpoints exact vital contributors for clinical trust."),
        ("Workflow Prioritization", "Linear manual ward rounds; nurses cannot easily determine which patient needs urgent attention first.", "Live Central Ward Heatmap: automatically ranks and sorts beds by acute deterioration urgency.")
    ]

    for row_idx, (dim, curr, prop) in enumerate(comparison_data, start=1):
        bg = RGBColor(0xFA, 0xFA, 0xFC) if row_idx % 2 == 1 else WHITE
        
        c0 = table.cell(row_idx, 0)
        c0.fill.solid()
        c0.fill.fore_color.rgb = bg
        p0 = c0.text_frame.paragraphs[0]
        p0.text = dim
        p0.font.name = "Petrona"
        p0.font.size = Pt(12.5)
        p0.font.bold = True
        p0.font.color.rgb = TEXT_DARK
        
        c1 = table.cell(row_idx, 1)
        c1.fill.solid()
        c1.fill.fore_color.rgb = bg
        p1 = c1.text_frame.paragraphs[0]
        p1.text = curr
        p1.font.name = "Petrona"
        p1.font.size = Pt(12.5)
        p1.font.color.rgb = CRIMSON if "Reactive" in curr or "85%" in curr else TEXT_MUTED

        c2 = table.cell(row_idx, 2)
        c2.fill.solid()
        c2.fill.fore_color.rgb = bg
        p2 = c2.text_frame.paragraphs[0]
        p2.text = prop
        p2.font.name = "Petrona"
        p2.font.size = Pt(12.5)
        p2.font.bold = True if "4 to 6" in prop or "65%" in prop else False
        p2.font.color.rgb = DARK_TEAL

    print("Slide 4 (Existing vs Proposed) configured.")

    # =========================================================================
    # SLIDE 5 (Original Slide 6): Innovation & USP
    # =========================================================================
    s5 = prs.slides[4]
    for s in s5.shapes:
        if s.name == 'Google Shape;178;p5':
            clear_shape_text(s)

    top_box = s5.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, Inches(0.55))
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "CORE INNOVATIONS: Why AroggyaGram-EWS Stands Out from Generic Clinical Systems"
    p.font.name = "Lora"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = PURPLE

    grid_w = Inches(8.25)
    grid_h = Inches(2.65)
    gap_x = Inches(0.5)
    gap_y = Inches(0.3)
    x1 = LEFT_MARGIN
    x2 = x1 + grid_w + gap_x
    y1 = Inches(3.75)
    y2 = y1 + grid_h + gap_y

    innovations = [
        (x1, y1, "🔍 1. BEDSIDE-EXPLAINABLE AI (XAI)", BLUE, [
            "Shapley Feature Decomposition: Replaces opaque black-box scores with real-time SHAP attributions.",
            "Plain-Language Clinical Rationale: Directly informs clinicians: '76% risk surge driven by SpO₂ trajectory (-4%/hr) combined with pulse pressure widening (+18 mmHg)'.",
            "Eliminates Physician Hesitation: Builds immediate clinical confidence and regulatory auditability."
        ]),
        (x2, y1, "🛡️ 2. HYBRID CLINICAL 'SAFETY-FIRST' ENGINE", EMERALD, [
            "Deterministic Rule Safety Net: Integrates validated NHS NEWS2 clinical scoring with deep temporal ML.",
            "Resilient Degradation Fallback: If telemetry packets are noisy or sensors detach, the system safely falls back to deterministic clinical baselines without dropping surveillance.",
            "Zero Hallucination Guarantee: High-stakes clinical triage decisions are anchored in physiological safety bounds."
        ]),
        (x1, y2, "🔇 3. CONTEXTUAL ALARM FATIGUE SUPPRESSION", AMBER, [
            "Signal Quality Indexing (SQI): Distinguishes patient motion, probe disconnects, and line flushes from genuine physiological collapse.",
            "Multivariate Cross-Confirmation: A sudden drop in SpO₂ without a corresponding pulse change or with motion noise is flagged as artifact, not code blue.",
            "65% Alarm Reduction: Drastically lowers nuisance alarms, protecting nurse attention for genuine emergencies."
        ]),
        (x2, y2, "⚡ 4. RESILIENT EDGE INFERENCE & HL7/FHIR READY", PURPLE, [
            "Local Edge Survivability: Capable of running local inference on bedside gateways or ward PCs (Raspberry Pi/Jetson); monitoring never stops during intranet outages.",
            "Open Healthcare Interoperability: Native HL7 FHIR v4 API connectors integrate seamlessly with existing hospital EHR systems, pulse oximeters, and patient monitors.",
            "Cross-Platform Dashboards: Responsive web workstation and low-power mobile alerts via Capacitor 6."
        ])
    ]

    for x, y, title, color, points in innovations:
        add_card(s5, x, y, grid_w, grid_h, WHITE, color, 1.8)
        tb = s5.shapes.add_textbox(x + Inches(0.2), y + Inches(0.12), grid_w - Inches(0.4), grid_h - Inches(0.25))
        ctf = tb.text_frame
        ctf.word_wrap = True
        
        hp = ctf.paragraphs[0]
        hp.text = title
        hp.font.name = "Lora"
        hp.font.size = Pt(15.5)
        hp.font.bold = True
        hp.font.color.rgb = color
        hp.space_after = Pt(7)
        
        for pt in points:
            p = ctf.add_paragraph()
            p.space_after = Pt(4)
            r = p.add_run()
            r.text = f"• {pt}"
            r.font.name = "Petrona"
            r.font.size = Pt(12)
            r.font.color.rgb = TEXT_DARK

    print("Slide 5 (Innovation & USP) configured.")

    # =========================================================================
    # SLIDE 6 (Original Slide 7): Objective & Scope of Solution
    # =========================================================================
    s6 = prs.slides[5]
    for s in s6.shapes:
        if s.name == 'Google Shape;196;p6':
            clear_shape_text(s)

    top_box = s6.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, Inches(0.55))
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "STRATEGIC GOALS & DEPLOYMENT BOUNDARIES: Clinical Objectives and Phased Scope"
    p.font.name = "Lora"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = PURPLE

    col_w = Inches(8.25)
    col_h = Inches(5.45)
    card_y_s6 = Inches(3.75)
    
    # Left: Objectives
    add_card(s6, x1, card_y_s6, col_w, col_h, WHITE, PURPLE, 2.0)
    tb1 = s6.shapes.add_textbox(x1 + Inches(0.25), card_y_s6 + Inches(0.15), col_w - Inches(0.5), col_h - Inches(0.3))
    tf1 = tb1.text_frame
    tf1.word_wrap = True
    hp1 = tf1.paragraphs[0]
    hp1.text = "🎯 KEY CLINICAL OBJECTIVES"
    hp1.font.name = "Lora"
    hp1.font.size = Pt(17)
    hp1.font.bold = True
    hp1.font.color.rgb = PURPLE
    hp1.space_after = Pt(12)

    objectives = [
        ("4–6 Hours Early Deterioration Prediction:", "Detect respiratory decompensation, septic trends, and hemodynamic instability hours before overt cardiac/respiratory failure occurs."),
        ("Interpretable Risk Scoring (DRI 0–100):", "Generate a transparent, continuously calibrated Deterioration Risk Index validated against clinical outcome thresholds."),
        ("Drastic Alarm Fatigue Reduction (>60%):", "Suppress transient motion spikes and false alarms, preserving healthcare staff focus for true physiological degradation."),
        ("Prioritized Nursing Surveillance:", "Transform disorganized ward visits into an automated urgency-ranked bed dashboard, allowing 1 nurse to safely monitor 20+ patients."),
        ("Reduction in In-Hospital Mortality & ICU Transfers:", "Directly lower preventable code blue emergencies and unpredicted ICU admissions by an estimated 25–35%.")
    ]
    for o_title, o_desc in objectives:
        p = tf1.add_paragraph()
        p.space_after = Pt(8)
        r1 = p.add_run()
        r1.text = f"✔ {o_title} "
        r1.font.name = "Petrona"
        r1.font.size = Pt(13)
        r1.font.bold = True
        r1.font.color.rgb = TEXT_DARK
        r2 = p.add_run()
        r2.text = o_desc
        r2.font.name = "Petrona"
        r2.font.size = Pt(12)
        r2.font.color.rgb = TEXT_MUTED

    # Right: Scope of Solution
    add_card(s6, x2, card_y_s6, col_w, col_h, WHITE, DARK_TEAL, 2.0)
    tb2 = s6.shapes.add_textbox(x2 + Inches(0.25), card_y_s6 + Inches(0.15), col_w - Inches(0.5), col_h - Inches(0.3))
    tf2 = tb2.text_frame
    tf2.word_wrap = True
    hp2 = tf2.paragraphs[0]
    hp2.text = "📋 IMPLEMENTATION SCOPE"
    hp2.font.name = "Lora"
    hp2.font.size = Pt(17)
    hp2.font.bold = True
    hp2.font.color.rgb = DARK_TEAL
    hp2.space_after = Pt(12)

    scopes = [
        ("IN-SCOPE (Current Phase & Hackathon Prototype):", [
            "General Medical/Surgical Wards & Intermediate Step-Down Units.",
            "Continuous tracking of 5 core vitals (HR, SpO₂, NIBP, RR, Temp) + AVPU consciousness level.",
            "Predictive ML model (Bi-LSTM + XGBoost) trained on MIMIC-IV and PhysioNet sepsis benchmarks.",
            "Web & Mobile Clinician Dashboard with live ward matrix, sparkline trends, and SHAP attributions.",
            "Multi-channel automated alerts (bedside visual, nurse station, and Rapid Response paging)."
        ]),
        ("FUTURE ROADMAP (Phase 2 & 3 Expansions):", [
            "Invasive ICU lines: Arterial blood pressure waves, capnography, and ventilator parameters.",
            "Multi-hospital federated learning framework for cross-institutional continuous model tuning.",
            "ABDM & National Health Stack integration for longitudinal post-discharge patient tracking."
        ])
    ]
    for s_title, s_points in scopes:
        p = tf2.add_paragraph()
        p.space_after = Pt(5)
        r = p.add_run()
        r.text = s_title
        r.font.name = "Petrona"
        r.font.size = Pt(13)
        r.font.bold = True
        r.font.color.rgb = DARK_TEAL if "IN-SCOPE" in s_title else TEXT_MUTED
        
        for pt in s_points:
            p_pt = tf2.add_paragraph()
            p_pt.space_after = Pt(3)
            r_pt = p_pt.add_run()
            r_pt.text = f"  • {pt}"
            r_pt.font.name = "Petrona"
            r_pt.font.size = Pt(12)
            r_pt.font.color.rgb = TEXT_DARK

    print("Slide 6 (Objective & Scope) configured.")

    # =========================================================================
    # SLIDE 7 (Original Slide 8): System Architecture
    # =========================================================================
    s7 = prs.slides[6]
    for s in s7.shapes:
        if s.name == 'Google Shape;214;p7':
            clear_shape_text(s)

    top_box = s7.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, Inches(0.55))
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "SYSTEM ARCHITECTURE: 4-Tier End-to-End Predictive Surveillance Pipeline"
    p.font.name = "Lora"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = PURPLE

    tier_w = Inches(3.85)
    tier_h = CONTENT_HEIGHT
    gap_tier = Inches(0.4)
    start_tier_x = LEFT_MARGIN

    tiers = [
        ("TIER 1: INGESTION", "IoT & Telemetry Layer", DARK_TEAL, [
            ("Patient Vital Sensors:", "Continuous SpO₂ finger probes, 3-lead ECG/HR, NIBP cuffs, digital thermometer, and respiratory bands."),
            ("Simulated Bedside Feeds:", "High-fidelity replay simulator streaming real patient deterioration cases from MIMIC-IV."),
            ("MQTT / WebSockets Broker:", "Sub-second event transport with local TLS encryption and buffered store-and-forward edge cache.")
        ]),
        ("TIER 2: PREPROCESSING", "Signal Quality & Windows", PURPLE, [
            ("Artifact Filtering:", "Embedded Kalman filters and Signal Quality Index (SQI) discard motion spikes and probe disconnections."),
            ("Sliding Temporal Windows:", "Aggregates telemetry into 5-min, 15-min, and 1-hour statistics (mean, SD, min/max, trend slope)."),
            ("Trajectory Velocity Engine:", "Calculates instantaneous rate-of-change (Δvital/Δt) and cross-parameter covariance.")
        ]),
        ("TIER 3: AI REASONING", "Dual-Engine Inference", BLUE, [
            ("NEWS2 Baseline Engine:", "Deterministic safety protocol computing standardized clinical baseline scores in real time."),
            ("Bi-LSTM + XGBoost Model:", "Temporal deep neural net capturing multi-vital deterioration signatures up to 6 hours ahead."),
            ("Explainable AI (SHAP):", "Computes Shapley feature attributions detailing exact clinical drivers behind every risk surge.")
        ]),
        ("TIER 4: CLINICAL ACTION", "Dashboard & Dispatch", CRIMSON, [
            ("Ward Matrix Dashboard:", "Interactive bed-grid showing real-time prioritized triage status (Green, Yellow, Orange, Red)."),
            ("Bedside Detail Drilldown:", "Vital trend sparklines, SHAP factor waterfall charts, and recommended clinical protocols."),
            ("Automated Escalation:", "Instant push notifications to nurse mobile devices and automated code escalation to Rapid Response Teams.")
        ])
    ]

    for i, (t_num, t_name, color, steps) in enumerate(tiers):
        tx = start_tier_x + i * (tier_w + gap_tier)
        add_card(s7, tx, CONTENT_TOP, tier_w, tier_h, WHITE, color, 2.0)
        
        tb = s7.shapes.add_textbox(tx + Inches(0.15), CONTENT_TOP + Inches(0.15), tier_w - Inches(0.3), tier_h - Inches(0.3))
        ctf = tb.text_frame
        ctf.word_wrap = True
        
        hp = ctf.paragraphs[0]
        hp.text = t_num
        hp.font.name = "Lora"
        hp.font.size = Pt(15)
        hp.font.bold = True
        hp.font.color.rgb = color
        
        sp = ctf.add_paragraph()
        sp.text = t_name
        sp.font.name = "Petrona"
        sp.font.size = Pt(12.5)
        sp.font.bold = True
        sp.font.color.rgb = TEXT_DARK
        sp.space_after = Pt(10)
        
        for s_title, s_desc in steps:
            p = ctf.add_paragraph()
            p.space_after = Pt(7)
            r1 = p.add_run()
            r1.text = f"• {s_title} "
            r1.font.name = "Petrona"
            r1.font.size = Pt(12)
            r1.font.bold = True
            r1.font.color.rgb = TEXT_DARK
            
            r2 = p.add_run()
            r2.text = s_desc
            r2.font.name = "Petrona"
            r2.font.size = Pt(11)
            r2.font.color.rgb = TEXT_MUTED

    print("Slide 7 (System Architecture) configured.")

    # =========================================================================
    # SLIDE 8 (Original Slide 9): Resources Required
    # =========================================================================
    s8 = prs.slides[7]
    for s in s8.shapes:
        if s.name == 'Google Shape;232;p8':
            clear_shape_text(s)

    top_box = s8.shapes.add_textbox(LEFT_MARGIN, SUBHEADER_TOP, TOTAL_WIDTH, Inches(0.55))
    tf = top_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "IMPLEMENTATION STACK: Technologies, Frameworks, Clinical Datasets, and Hardware"
    p.font.name = "Lora"
    p.font.size = Pt(16)
    p.font.bold = True
    p.font.color.rgb = PURPLE

    resources = [
        (x1, y1, "🤖 AI / ML & EXPLAINABILITY STACK", PURPLE, [
            ("Core Programming:", "Python 3.11+ environment with PyTorch and TensorFlow for deep temporal modeling."),
            ("Predictive Time-Series Algorithms:", "Bi-Directional LSTM, Temporal Convolutional Networks (TCN), and XGBoost."),
            ("Explainable AI (XAI) Frameworks:", "SHAP (TreeSHAP & KernelSHAP), Captum for feature attribution and model interpretability."),
            ("Signal Processing:", "FilterPy & SciPy for Kalman filtering, multi-scale peak detection, and artifact suppression.")
        ]),
        (x2, y1, "📊 CLINICAL BENCHMARKING DATASETS", DARK_TEAL, [
            ("MIMIC-IV Clinical Database (PhysioNet):", "70,000+ real hospital and ICU admissions with continuous vital telemetry and clinical outcomes."),
            ("PhysioNet Sepsis Challenge 2019:", "Validated benchmark for early prediction of physiological shock, organ dysfunction, and in-ward mortality."),
            ("Real-Time Telemetry Simulator:", "In-house vital sign degradation simulator streaming realistic deteriorating cardiac and respiratory profiles.")
        ]),
        (x1, y2, "💻 CLINICIAN DASHBOARD & MOBILE INTERFACE", BLUE, [
            ("Central Web Workstation:", "React 19 + TypeScript, Tailwind CSS, Vite for lightning-fast sub-second ward matrix rendering."),
            ("Telemetry Data Visualization:", "Recharts and Chart.js for live 6-vital sparklines, radar charts, and SHAP factor waterfalls."),
            ("Native Mobile / Tablet Shell:", "Capacitor 6 packaging for duty nurse Android / iOS tablets with push notifications and audible priority alerts.")
        ]),
        (x2, y2, "⚙️ STREAMING, CLOUD & HARDWARE INFRASTRUCTURE", EMERALD, [
            ("Real-Time Event Transport:", "MQTT (Eclipse Mosquitto) broker and WebSockets (FastAPI / Node.js) for ultra-low latency vital streaming."),
            ("Database & Audit Trail:", "Supabase / PostgreSQL with TimescaleDB time-series extensions, Row Level Security (RLS), and HIPAA-compliant logs."),
            ("Edge Gateway Hardware:", "Raspberry Pi 4 / NVIDIA Jetson Nano / Ward Mini-PC for offline survivable local AI inference."),
            ("Hospital EHR Standards:", "HL7 FHIR v4 API adapters for bi-directional electronic health record interoperability.")
        ])
    ]

    for x, y, title, color, items in resources:
        add_card(s8, x, y, grid_w, grid_h, WHITE, color, 1.8)
        tb = s8.shapes.add_textbox(x + Inches(0.2), y + Inches(0.12), grid_w - Inches(0.4), grid_h - Inches(0.25))
        ctf = tb.text_frame
        ctf.word_wrap = True
        
        hp = ctf.paragraphs[0]
        hp.text = title
        hp.font.name = "Lora"
        hp.font.size = Pt(15.5)
        hp.font.bold = True
        hp.font.color.rgb = color
        hp.space_after = Pt(7)
        
        for i_lbl, i_val in items:
            p = ctf.add_paragraph()
            p.space_after = Pt(4)
            r1 = p.add_run()
            r1.text = f"• {i_lbl} "
            r1.font.name = "Petrona"
            r1.font.size = Pt(12)
            r1.font.bold = True
            r1.font.color.rgb = TEXT_DARK
            
            r2 = p.add_run()
            r2.text = i_val
            r2.font.name = "Petrona"
            r2.font.size = Pt(11.5)
            r2.font.color.rgb = TEXT_MUTED

    print("Slide 8 (Resources Required) configured.")

    # =========================================================================
    # SLIDE 9 (Original Slide 10): Thank You!
    # =========================================================================
    s9 = prs.slides[8]
    
    # In slide 10, the "Thank You!" header group ends around Y = 4.35 inches
    c_y = Inches(4.55)
    c_h = Inches(4.75)
    
    # Left Card: Impact & Value Delivered
    add_card(s9, x1, c_y, col_w, c_h, WHITE, PURPLE, 2.0)
    tb_imp = s9.shapes.add_textbox(x1 + Inches(0.25), c_y + Inches(0.15), col_w - Inches(0.5), c_h - Inches(0.3))
    tf_imp = tb_imp.text_frame
    tf_imp.word_wrap = True
    
    hp_imp = tf_imp.paragraphs[0]
    hp_imp.text = "🌟 SUMMARY OF VALUE & CLINICAL IMPACT"
    hp_imp.font.name = "Lora"
    hp_imp.font.size = Pt(16.5)
    hp_imp.font.bold = True
    hp_imp.font.color.rgb = PURPLE
    hp_imp.space_after = Pt(10)

    impacts = [
        ("Transforming Reactive Crisis into Proactive Care:", "Replaces delayed code blues with actionable clinical intervention windows hours before irreversible organ damage."),
        ("⏱️ 4–6 Hours Clinical Lead Time:", "Empowers Rapid Response Teams (RRT) to administer fluids, adjust ventilation, or titrate inotropes before cardiac collapse."),
        ("📉 65% Reduction in Alarm Fatigue:", "Advanced Signal Quality Indexing (SQI) filters sensor noise, restoring clinician trust in bedside alarms."),
        ("🔍 100% Explainable AI Decisions:", "Transparent SHAP factor decomposition eliminates black-box hesitation, fostering genuine clinical adoption."),
        ("📱 Production-Grade Implementation:", "Tested, cross-platform architecture ready for immediate simulation and general ward pilot deployment.")
    ]
    for i_title, i_desc in impacts:
        p = tf_imp.add_paragraph()
        p.space_after = Pt(7)
        r1 = p.add_run()
        r1.text = f"{i_title} "
        r1.font.name = "Petrona"
        r1.font.size = Pt(12.5)
        r1.font.bold = True
        r1.font.color.rgb = TEXT_DARK
        
        r2 = p.add_run()
        r2.text = i_desc
        r2.font.name = "Petrona"
        r2.font.size = Pt(11.5)
        r2.font.color.rgb = TEXT_MUTED

    # Right Card: Project & Team Contacts
    add_card(s9, x2, c_y, col_w, c_h, WHITE, DARK_TEAL, 2.0)
    tb_cnt = s9.shapes.add_textbox(x2 + Inches(0.25), c_y + Inches(0.15), col_w - Inches(0.5), c_h - Inches(0.3))
    tf_cnt = tb_cnt.text_frame
    tf_cnt.word_wrap = True
    
    hp_cnt = tf_cnt.paragraphs[0]
    hp_cnt.text = "🤝 TEAM & PROJECT REPOSITORY"
    hp_cnt.font.name = "Lora"
    hp_cnt.font.size = Pt(16.5)
    hp_cnt.font.bold = True
    hp_cnt.font.color.rgb = DARK_TEAL
    hp_cnt.space_after = Pt(10)

    contacts = [
        ("Problem Statement:", "Problem Statement 1: AI-Based Early Warning System for Patient Health Deterioration"),
        ("Project Platform:", "AroggyaGram-EWS | Intelligent Ward Surveillance Network"),
        ("Team Lead:", "Justin Joe Mathew (justin.ajce@gmail.com | +91 95391 41210)"),
        ("Team Members:", "Krishnajith H  •  Jerin Jomy  •  Joel Binoy"),
        ("Institution:", "Amal Jyothi College of Engineering"),
        ("Source Code & Docs:", "github.com/jvstin47/AroggyaGram-3"),
        ("Working Prototypes:", "Interactive Ward Dashboard + Android APK Build available for live testing.")
    ]
    for c_lbl, c_val in contacts:
        p = tf_cnt.add_paragraph()
        p.space_after = Pt(6)
        r1 = p.add_run()
        r1.text = f"{c_lbl} "
        r1.font.name = "Petrona"
        r1.font.size = Pt(12.5)
        r1.font.bold = True
        r1.font.color.rgb = DARK_TEAL if "Lead" in c_lbl or "Code" in c_lbl else TEXT_DARK
        
        r2 = p.add_run()
        r2.text = c_val
        r2.font.name = "Petrona"
        r2.font.size = Pt(11.5)
        r2.font.color.rgb = BLUE if "github" in c_val else TEXT_MUTED

    p_qa = tf_cnt.add_paragraph()
    p_qa.space_before = Pt(8)
    r_qa = p_qa.add_run()
    r_qa.text = "💬 We welcome your questions and feedback!"
    r_qa.font.name = "Lora"
    r_qa.font.size = Pt(14)
    r_qa.font.bold = True
    r_qa.font.color.rgb = PURPLE

    print("Slide 9 (Thank You) configured.")

    # Save presentation
    prs.save(output_path)
    print(f"\n=======================================================")
    print(f"🎉 Successfully generated: {output_path}")
    print(f"=======================================================")

if __name__ == '__main__':
    build_presentation()
