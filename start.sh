#!/bin/bash

echo "=== Instagram Clone 시작 ==="

# 백엔드 실행
echo "백엔드 서버 시작중... (http://localhost:8000)"
cd "$(dirname "$0")/backend"
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

# 잠깐 대기
sleep 2

# 프론트엔드 실행
echo "프론트엔드 시작중... (http://localhost:3000)"
cd "$(dirname "$0")/frontend"
npm start &
FRONTEND_PID=$!

echo ""
echo "서버가 실행되었습니다!"
echo "브라우저에서 http://localhost:3000 으로 접속하세요"
echo ""
echo "종료하려면 Ctrl+C 를 누르세요"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo '서버 종료'" INT
wait
