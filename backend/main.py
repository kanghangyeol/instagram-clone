from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import Optional, List
import models, schemas, auth
from database import engine, get_db
import shutil, os, uuid

models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# ── 유틸 ──────────────────────────────────────────────
def build_user_out(user, db, current_user=None):
    return schemas.UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        bio=user.bio or "",
        profile_image=user.profile_image or "",
        created_at=user.created_at,
        followers_count=db.query(models.Follow).filter(models.Follow.following_id == user.id).count(),
        following_count=db.query(models.Follow).filter(models.Follow.follower_id == user.id).count(),
        posts_count=db.query(models.Post).filter(models.Post.owner_id == user.id).count(),
    )

def build_post_out(post, db, current_user=None):
    is_liked = False
    if current_user:
        is_liked = db.query(models.Like).filter(
            models.Like.user_id == current_user.id,
            models.Like.post_id == post.id
        ).first() is not None
    return schemas.PostOut(
        id=post.id,
        caption=post.caption or "",
        image_url=post.image_url or "",
        owner_id=post.owner_id,
        created_at=post.created_at,
        owner=build_user_out(post.owner, db),
        likes_count=db.query(models.Like).filter(models.Like.post_id == post.id).count(),
        comments_count=db.query(models.Comment).filter(models.Comment.post_id == post.id).count(),
        is_liked=is_liked,
    )

# ── 인증 ──────────────────────────────────────────────
@app.post("/auth/register", response_model=schemas.Token)
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.username == user_data.username).first():
        raise HTTPException(status_code=400, detail="이미 사용 중인 아이디입니다")
    if db.query(models.User).filter(models.User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="이미 사용 중인 이메일입니다")
    user = models.User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=auth.get_password_hash(user_data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = auth.create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer", "user": build_user_out(user, db)}

@app.post("/auth/login", response_model=schemas.Token)
def login(user_data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == user_data.username).first()
    if not user or not auth.verify_password(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="아이디 또는 비밀번호가 틀렸습니다")
    token = auth.create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer", "user": build_user_out(user, db)}

@app.get("/auth/me", response_model=schemas.UserOut)
def get_me(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return build_user_out(current_user, db, current_user)

# ── 게시글 ─────────────────────────────────────────────
@app.post("/posts", response_model=schemas.PostOut)
def create_post(
    caption: str = Form(""),
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    ext = os.path.splitext(image.filename)[1]
    filename = f"{uuid.uuid4()}{ext}"
    filepath = f"uploads/{filename}"
    with open(filepath, "wb") as f:
        shutil.copyfileobj(image.file, f)
    post = models.Post(caption=caption, image_url=f"/uploads/{filename}", owner_id=current_user.id)
    db.add(post)
    db.commit()
    db.refresh(post)
    return build_post_out(post, db, current_user)

@app.get("/posts", response_model=List[schemas.PostOut])
def get_feed(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    posts = db.query(models.Post).order_by(models.Post.created_at.desc()).all()
    return [build_post_out(p, db, current_user) for p in posts]

@app.get("/posts/{post_id}", response_model=schemas.PostOut)
def get_post(post_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    return build_post_out(post, db, current_user)

@app.delete("/posts/{post_id}")
def delete_post(post_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    if post.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="권한이 없습니다")
    db.delete(post)
    db.commit()
    return {"message": "삭제되었습니다"}

# ── 좋아요 ─────────────────────────────────────────────
@app.post("/posts/{post_id}/like")
def toggle_like(post_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    like = db.query(models.Like).filter(models.Like.user_id == current_user.id, models.Like.post_id == post_id).first()
    if like:
        db.delete(like)
        db.commit()
        return {"liked": False}
    new_like = models.Like(user_id=current_user.id, post_id=post_id)
    db.add(new_like)
    db.commit()
    return {"liked": True}

# ── 댓글 ───────────────────────────────────────────────
@app.get("/posts/{post_id}/comments", response_model=List[schemas.CommentOut])
def get_comments(post_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    comments = db.query(models.Comment).filter(models.Comment.post_id == post_id).order_by(models.Comment.created_at).all()
    result = []
    for c in comments:
        result.append(schemas.CommentOut(
            id=c.id, content=c.content, user_id=c.user_id, post_id=c.post_id,
            created_at=c.created_at, user=build_user_out(c.user, db)
        ))
    return result

@app.post("/posts/{post_id}/comments", response_model=schemas.CommentOut)
def create_comment(post_id: int, comment_data: schemas.CommentCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    post = db.query(models.Post).filter(models.Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다")
    comment = models.Comment(content=comment_data.content, user_id=current_user.id, post_id=post_id)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return schemas.CommentOut(
        id=comment.id, content=comment.content, user_id=comment.user_id,
        post_id=comment.post_id, created_at=comment.created_at,
        user=build_user_out(current_user, db)
    )

@app.delete("/comments/{comment_id}")
def delete_comment(comment_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    comment = db.query(models.Comment).filter(models.Comment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="댓글을 찾을 수 없습니다")
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="권한이 없습니다")
    db.delete(comment)
    db.commit()
    return {"message": "삭제되었습니다"}

# ── 유저 / 팔로우 ───────────────────────────────────────
@app.get("/users/{username}", response_model=schemas.UserOut)
def get_user(username: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="유저를 찾을 수 없습니다")
    return build_user_out(user, db, current_user)

@app.get("/users/{username}/posts", response_model=List[schemas.PostOut])
def get_user_posts(username: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="유저를 찾을 수 없습니다")
    posts = db.query(models.Post).filter(models.Post.owner_id == user.id).order_by(models.Post.created_at.desc()).all()
    return [build_post_out(p, db, current_user) for p in posts]

@app.post("/users/{username}/follow")
def toggle_follow(username: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(status_code=404, detail="유저를 찾을 수 없습니다")
    if target.id == current_user.id:
        raise HTTPException(status_code=400, detail="자기 자신을 팔로우할 수 없습니다")
    follow = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == target.id).first()
    if follow:
        db.delete(follow)
        db.commit()
        return {"following": False}
    new_follow = models.Follow(follower_id=current_user.id, following_id=target.id)
    db.add(new_follow)
    db.commit()
    return {"following": True}

@app.get("/users/{username}/is-following")
def is_following(username: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(status_code=404, detail="유저를 찾을 수 없습니다")
    follow = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == target.id).first()
    return {"following": follow is not None}

@app.put("/users/me/profile")
def update_profile(
    bio: str = Form(""),
    profile_image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    current_user.bio = bio
    if profile_image and profile_image.filename:
        ext = os.path.splitext(profile_image.filename)[1]
        filename = f"{uuid.uuid4()}{ext}"
        filepath = f"uploads/{filename}"
        with open(filepath, "wb") as f:
            shutil.copyfileobj(profile_image.file, f)
        current_user.profile_image = f"/uploads/{filename}"
    db.commit()
    db.refresh(current_user)
    return build_user_out(current_user, db, current_user)
