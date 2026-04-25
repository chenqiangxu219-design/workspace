#!/usr/bin/env python3
"""
腹膜透析机推广微信小程序 - 后端API
功能模块：
1. 患者管理
2. 健康数据记录
3. 用药提醒
4. 社群功能
5. 数据收集与分析
"""

from flask import Flask, request, jsonify, session
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from datetime import datetime, timedelta
import jwt
import bcrypt
import os
from functools import wraps

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dialysis-app-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///dialysis.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
CORS(app)

# 数据库模型
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    openid = db.Column(db.String(100), unique=True, nullable=False)
    phone = db.Column(db.String(20), unique=True)
    name = db.Column(db.String(50))
    age = db.Column(db.Integer)
    gender = db.Column(db.String(10))
    diagnosis_date = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    health_records = db.relationship('HealthRecord', backref='user', lazy=True)
    medications = db.relationship('Medication', backref='user', lazy=True)

class HealthRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    record_date = db.Column(db.DateTime, default=datetime.utcnow)
    blood_pressure_systolic = db.Column(db.Integer)
    blood_pressure_diastolic = db.Column(db.Integer)
    blood_sugar = db.Column(db.Float)
    weight = db.Column(db.Float)
    urine_volume = db.Column(db.Integer)
    notes = db.Column(db.Text)

class Medication(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    dosage = db.Column(db.String(50))
    frequency = db.Column(db.String(50))
    reminder_times = db.Column(db.String(200))  # JSON字符串存储提醒时间
    start_date = db.Column(db.DateTime, default=datetime.utcnow)
    end_date = db.Column(db.DateTime)
    is_active = db.Column(db.Boolean, default=True)

class CommunityPost(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String(200))
    content = db.Column(db.Text, nullable=False)
    post_type = db.Column(db.String(20), default='experience')  # experience, question, support
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    likes = db.Column(db.Integer, default=0)
    comments = db.Column(db.Integer, default=0)

# 认证装饰器
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'Token缺失'}), 401
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
            current_user = User.query.filter_by(openid=data['openid']).first()
        except:
            return jsonify({'error': 'Token无效'}), 401
        return f(current_user, *args, **kwargs)
    return decorated

# 路由定义
@app.route('/api/auth/login', methods=['POST'])
def login():
    """微信登录接口"""
    data = request.get_json()
    openid = data.get('openid')
    if not openid:
        return jsonify({'error': 'OpenID缺失'}), 400
    
    user = User.query.filter_by(openid=openid).first()
    if not user:
        # 自动注册新用户
        user = User(openid=openid)
        db.session.add(user)
        db.session.commit()
    
    token = jwt.encode({
        'openid': user.openid,
        'exp': datetime.utcnow() + timedelta(days=30)
    }, app.config['SECRET_KEY'], algorithm="HS256")
    
    return jsonify({
        'token': token,
        'user': {
            'id': user.id,
            'openid': user.openid,
            'name': user.name,
            'phone': user.phone
        }
    })

@app.route('/api/user/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    """获取用户资料"""
    return jsonify({
        'id': current_user.id,
        'openid': current_user.openid,
        'name': current_user.name,
        'phone': current_user.phone,
        'age': current_user.age,
        'gender': current_user.gender,
        'diagnosis_date': current_user.diagnosis_date
    })

@app.route('/api/user/profile', methods=['POST'])
@token_required
def update_profile(current_user):
    """更新用户资料"""
    data = request.get_json()
    current_user.name = data.get('name', current_user.name)
    current_user.phone = data.get('phone', current_user.phone)
    current_user.age = data.get('age', current_user.age)
    current_user.gender = data.get('gender', current_user.gender)
    
    diagnosis_date_str = data.get('diagnosis_date')
    if diagnosis_date_str:
        current_user.diagnosis_date = datetime.strptime(diagnosis_date_str, '%Y-%m-%d')
    
    db.session.commit()
    return jsonify({'message': '资料更新成功'})

@app.route('/api/health/record', methods=['POST'])
@token_required
def add_health_record(current_user):
    """添加健康记录"""
    data = request.get_json()
    record = HealthRecord(
        user_id=current_user.id,
        blood_pressure_systolic=data.get('blood_pressure_systolic'),
        blood_pressure_diastolic=data.get('blood_pressure_diastolic'),
        blood_sugar=data.get('blood_sugar'),
        weight=data.get('weight'),
        urine_volume=data.get('urine_volume'),
        notes=data.get('notes', '')
    )
    db.session.add(record)
    db.session.commit()
    return jsonify({'message': '记录添加成功', 'record_id': record.id})

@app.route('/api/health/records', methods=['GET'])
@token_required
def get_health_records(current_user):
    """获取健康记录列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    records = HealthRecord.query.filter_by(user_id=current_user.id)\
        .order_by(HealthRecord.record_date.desc())\
        .paginate(page=page, per_page=per_page)
    
    return jsonify({
        'records': [{
            'id': r.id,
            'record_date': r.record_date.strftime('%Y-%m-%d %H:%M'),
            'blood_pressure': f"{r.blood_pressure_systolic}/{r.blood_pressure_diastolic}" if r.blood_pressure_systolic else None,
            'blood_sugar': r.blood_sugar,
            'weight': r.weight,
            'urine_volume': r.urine_volume,
            'notes': r.notes
        } for r in records.items],
        'total': records.total,
        'pages': records.pages
    })

@app.route('/api/medication/add', methods=['POST'])
@token_required
def add_medication(current_user):
    """添加用药提醒"""
    data = request.get_json()
    medication = Medication(
        user_id=current_user.id,
        name=data['name'],
        dosage=data.get('dosage', ''),
        frequency=data.get('frequency', ''),
        reminder_times=data.get('reminder_times', '[]'),
        end_date=datetime.strptime(data['end_date'], '%Y-%m-%d') if data.get('end_date') else None
    )
    db.session.add(medication)
    db.session.commit()
    return jsonify({'message': '用药提醒添加成功', 'medication_id': medication.id})

@app.route('/api/community/post', methods=['POST'])
@token_required
def create_post(current_user):
    """发布社群帖子"""
    data = request.get_json()
    post = CommunityPost(
        user_id=current_user.id,
        title=data.get('title', ''),
        content=data['content'],
        post_type=data.get('post_type', 'experience')
    )
    db.session.add(post)
    db.session.commit()
    return jsonify({'message': '发布成功', 'post_id': post.id})

@app.route('/api/community/posts', methods=['GET'])
def get_community_posts():
    """获取社群帖子列表"""
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    
    posts = CommunityPost.query.order_by(CommunityPost.created_at.desc())\
        .paginate(page=page, per_page=per_page)
    
    return jsonify({
        'posts': [{
            'id': p.id,
            'title': p.title,
            'content': p.content[:200] + '...' if len(p.content) > 200 else p.content,
            'post_type': p.post_type,
            'created_at': p.created_at.strftime('%Y-%m-%d %H:%M'),
            'likes': p.likes,
            'comments': p.comments,
            'author': User.query.get(p.user_id).name or '匿名用户'
        } for p in posts.items],
        'total': posts.total,
        'pages': posts.pages
    })

# 数据收集问卷接口
@app.route('/api/survey/submit', methods=['POST'])
@token_required
def submit_survey(current_user):
    """提交问卷数据"""
    data = request.get_json()
    # 这里可以存储问卷数据到专门的表
    return jsonify({'message': '问卷提交成功'})

# 健康数据分析
@app.route('/api/health/analysis', methods=['GET'])
@token_required
def health_analysis(current_user):
    """获取健康数据分析"""
    records = HealthRecord.query.filter_by(user_id=current_user.id)\
        .order_by(HealthRecord.record_date.desc())\
        .limit(30).all()
    
    if len(records) < 2:
        return jsonify({'message': '数据不足，无法分析'})
    
    # 简单分析逻辑
    blood_pressures = [(r.blood_pressure_systolic, r.blood_pressure_diastolic) 
                      for r in records if r.blood_pressure_systolic]
    blood_sugars = [r.blood_sugar for r in records if r.blood_sugar]
    weights = [r.weight for r in records if r.weight]
    
    analysis = {
        'blood_pressure_trend': 'stable',
        'blood_sugar_trend': 'stable',
        'weight_trend': 'stable',
        'last_record_date': records[0].record_date.strftime('%Y-%m-%d')
    }
    
    if blood_pressures:
        avg_systolic = sum(bp[0] for bp in blood_pressures) / len(blood_pressures)
        avg_diastolic = sum(bp[1] for bp in blood_pressures) / len(blood_pressures)
        analysis['avg_blood_pressure'] = f"{avg_systolic:.1f}/{avg_diastolic:.1f}"
        
        if avg_systolic > 140 or avg_diastolic > 90:
            analysis['blood_pressure_trend'] = 'high'
            analysis['alert'] = '血压偏高，请及时就医'
    
    if blood_sugars:
        avg_blood_sugar = sum(blood_sugars) / len(blood_sugars)
        analysis['avg_blood_sugar'] = f"{avg_blood_sugar:.1f}"
        
        if avg_blood_sugar > 7.0:
            analysis['blood_sugar_trend'] = 'high'
            if 'alert' not in analysis:
                analysis['alert'] = '血糖偏高，请注意饮食控制'
    
    return jsonify(analysis)

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)