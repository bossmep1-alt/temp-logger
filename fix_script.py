import re

with open(r'c:\TempLogger\apps_script.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Remove only the bad partial declaration: const LOGO_BASE64 = ';\r\n or \n
# while keeping the valid one that starts with const LOGO_BASE64 = "iV..."
bad_pattern = r"const LOGO_BASE64 = ';\r?\n"
content = re.sub(bad_pattern, '', content, count=1)

with open(r'c:\TempLogger\apps_script.js', 'w', encoding='utf-8') as f:
    f.write(content)

lines = content.split('\n')
print(f'Done. Total lines: {len(lines)}')
for i, ln in enumerate(lines[-6:]):
    print(f'  {len(lines)-6+i}: {repr(ln[:80])}')
