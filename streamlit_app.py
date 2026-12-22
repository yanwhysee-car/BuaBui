from pathlib import Path

import streamlit as st

st.set_page_config(page_title="跋桮 BuaBui", layout="wide")
st.markdown(
    """<style>
    [data-testid="stHeader"] { display: none; }
    [data-testid="stMainBlockContainer"] { padding: 0; max-width: none; }
    [data-testid="stMainBlockContainer"] iframe {
        display: block; width: 100%; height: 100vh; height: 100dvh;
    }
    </style>""",
    unsafe_allow_html=True,
)
page = Path(__file__).with_name("BuaBui-standalone.html")
st.iframe(page, height="stretch", alt="跋桮 BuaBui 问杯体验")
