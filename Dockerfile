FROM python:3.12-slim-bookworm@sha256:632b142d1919e68b62ff253ce73cec78dc0ea7ae7809f096f50e36311ac3d0b2
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 BIND=0.0.0.0 PORT=8000 COUNTERBRIEF_DB=/store/counterbrief.sqlite TZ=Asia/Kolkata
RUN mkdir /store && chown 10001:10001 /store
COPY *.py *.js *.css *.html *.woff2 templates.json FONT-LICENSE.txt ICON-LICENSE.txt ./
COPY data ./data
COPY model ./model
USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=5s CMD python -c "import json,urllib.request as u;assert json.load(u.urlopen('http://127.0.0.1:8000/health'))['ok']"
CMD ["python3","run.py"]
