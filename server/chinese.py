"""High-precision title patterns; optional local translation if a trusted model is installed."""

import functools, os, re


@functools.lru_cache(maxsize=1)
def model():
    if not os.environ.get("WV_EN_ZH_MODEL"):
        return None
    from pathlib import Path
    import ctranslate2, sentencepiece

    folder = Path(os.environ["WV_EN_ZH_MODEL"])
    return (
        ctranslate2.Translator(str(folder / "model"), device="cpu", intra_threads=2),
        sentencepiece.SentencePieceProcessor(
            model_file=str(folder / "sentencepiece.model")
        ),
    )


def translate(text):
    if not text or len(text) > 512:
        return text
    if re.fullmatch(r"Node\.js v[0-9.]+ to v[0-9.]+", text):
        return text.replace(" to ", " 升级至 ")
    if re.fullmatch(r"Node\.js [0-9.]+ is now available!", text):
        return text.replace(" is now available!", " 现已发布")
    try:
        if not model():
            return text
        translator, codec = model()
        tokens = codec.encode(text, out_type=str)
        output = translator.translate_batch(
            [tokens], beam_size=3, max_decoding_length=220
        )[0]
        result = codec.decode(output.hypotheses[0])
        if re.findall(r"\d+", text) != re.findall(r"\d+", result) or not re.search(
            "[一-鿿]", result
        ):
            return text
        return result
    except Exception:
        return text
