from pathlib import Path

import streamlit as st
from streamlit.components.v1 import html

st.set_page_config(page_title="跋桮 BuaBui", layout="wide")
st.markdown(
    """<style>
    [data-testid="stHeader"] { display: none; }
    [data-testid="stMainBlockContainer"] { padding: 0; max-width: none; }
    iframe[title="streamlit.components.v1.html"] {
        display: block; width: 100%; height: 100vh; height: 100dvh;
    }
    </style>""",
    unsafe_allow_html=True,
)
page = Path(__file__).with_name("BuaBui-standalone.html")
html(page.read_text(encoding="utf-8"), height=900, scrolling=True)
