from PIL import Image
src = Image.open("shots/33-app-p5-exploded.png").convert("RGB")
print("src", src.size)
# 裁掉左侧 DSH 会话栏 + 底部弹幕/吉祥物，只留插件面板
crop = src.crop((278, 0, 1580, 962))
crop.save("shots/base-cr04.png")
print("base", crop.size)
