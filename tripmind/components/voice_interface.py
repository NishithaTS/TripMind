"""Browser Speech Recognition & Speech Synthesis widget for Streamlit."""

import html
import streamlit.components.v1 as components


def render_voice_controls(latest_assistant_text: str = "") -> None:
    """
    Embed browser Web Speech API controls for voice input and spoken TTS playback.
    Falls back cleanly with explicit browser support and permission guidance.
    """
    safe_reply = html.escape(latest_assistant_text[:700]).replace("\n", " ")
    components.html(
        f"""
        <div style="font-family: Manrope, sans-serif; border: 1px solid #E4E7EC; border-radius: 12px; padding: 12px 16px; background: #F8F9FC;">
          <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
            <button id="tm-mic-btn" onclick="startRecognition()" style="background:#4F7CFF;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer;">
              Start Voice Input
            </button>
            <button id="tm-speak-btn" onclick="speakLatest()" style="background:#101828;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer;">
              Speak Latest Reply
            </button>
            <select id="tm-lang" style="border:1px solid #D0D5DD;border-radius:8px;padding:7px 10px;background:#fff;color:#101828;">
              <option value="en-IN">English (India)</option>
              <option value="en-US">English (US)</option>
            </select>
            <span id="tm-voice-status" style="font-size:13px;color:#667085;">Ready</span>
          </div>
          <div id="tm-transcript" style="margin-top:8px;font-size:13px;color:#101828;"></div>
        </div>
        <script>
          const latestText = `{safe_reply}`;
          function startRecognition() {{
            const status = document.getElementById('tm-voice-status');
            const out = document.getElementById('tm-transcript');
            const lang = document.getElementById('tm-lang').value;
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) {{
              status.textContent = "Speech recognition is not supported in this browser. Please type in the chat box below.";
              return;
            }}
            const rec = new SR();
            rec.lang = lang;
            rec.interimResults = false;
            status.textContent = "Listening... speak now.";
            rec.onresult = (e) => {{
              const text = e.results[0][0].transcript;
              status.textContent = "Recognized speech (copy or send in chat):";
              out.textContent = text;
            }};
            rec.onerror = (e) => {{
              status.textContent = "Microphone unavailable or permission denied (" + e.error + "). Use text chat fallback.";
            }};
            rec.start();
          }}
          function speakLatest() {{
            const status = document.getElementById('tm-voice-status');
            if (!('speechSynthesis' in window)) {{
              status.textContent = "Speech synthesis is unsupported in this browser.";
              return;
            }}
            if (!latestText) {{
              status.textContent = "No assistant reply yet to speak.";
              return;
            }}
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(latestText);
            utter.lang = document.getElementById('tm-lang').value;
            window.speechSynthesis.speak(utter);
            status.textContent = "Speaking latest reply...";
            utter.onend = () => {{ status.textContent = "Ready"; }};
          }}
        </script>
        """,
        height=115,
    )
