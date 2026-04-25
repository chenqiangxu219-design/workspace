#!/usr/bin/env python3
import random
import time

print('=== 修仙游戏 v1.0 ===')
print('欢迎来到修仙世界！')

# 玩家状态
player_name = "修仙者"
cultivation_level = 0
exp = 0
exp_needed = 100
health = 100
max_health = 100
stamina = 100
max_stamina = 100
inventory = []
age = 18

print(f'欢迎，{player_name}！')
print('你是一名刚刚踏上修仙之路的凡人。')
print('输入数字选择操作，按回车确认')

def show_status():
    print(f'\n=== {player_name}的状态 ===')
    print(f'等级：{cultivation_level} 重')
    print(f'修为：{exp}/{exp_needed}')
    print(f'年龄：{age} 岁')
    print(f'生命：{health}/{max_health}')
    print(f'体力：{stamina}/{max_stamina}')
    print(f'物品：{inventory}')
    print('=' * 30)

def cultivate():
    global exp, cultivation_level, exp_needed, health, stamina, max_health, max_stamina
    print('\n=== 修炼 ===')
    print('你开始运转功法，吸收天地灵气...')
    
    if stamina < 20:
        print('体力不足，无法修炼！')
        return
        
    stamina -= 20
    exp_gain = random.randint(10, 30) + cultivation_level * 5
    exp += exp_gain
    print(f'你获得了 {exp_gain} 点修为！')
    
    if exp >= exp_needed:
        cultivation_level += 1
        exp = 0
        exp_needed = (cultivation_level + 1) * 100
        max_health += 20
        health = max_health
        max_stamina += 10
        stamina = max_stamina
        print(f'\n🎉 恭喜！你突破到了第 {cultivation_level} 重！')

def rest():
    global health, stamina, age
    print('\n=== 休息 ===')
    print('你开始调息恢复...')
    recover_amount = 30 + cultivation_level * 5
    health = min(max_health, health + recover_amount)
    stamina = min(max_stamina, stamina + recover_amount)
    print(f'恢复 {recover_amount} 点生命值和体力！')
    age += 0.1

def explore():
    global stamina, health, exp, inventory
    print('\n=== 探索 ===')
    
    if stamina < 30:
        print('体力不足，无法探索！')
        return
        
    stamina -= 30
    events = ['发现灵药', '遇到妖兽', '发现洞府', '遇到其他修仙者']
    event = random.choice(events)
    print(f'事件：{event}')
    
    if event == '发现灵药':
        herbs = ['灵草', '灵芝', '朱果']
        herb = random.choice(herbs)
        inventory.append(herb)
        print(f'你获得了 {herb}！')
    elif event == '遇到妖兽':
        print('你遇到了一只妖兽！')
        damage = random.randint(10, 20)
        health -= damage
        print(f'妖兽对你造成了 {damage} 点伤害！')
        if health > 0:
            exp_gain = random.randint(20, 40)
            exp += exp_gain
            print(f'击败妖兽，获得 {exp_gain} 点修为！')

# 游戏主循环
while health > 0 and cultivation_level < 10:
    show_status()
    print('\n请选择操作：')
    print('1. 修炼')
    print('2. 休息')
    print('3. 探索')
    print('4. 退出')
    
    try:
        choice = int(input('> '))
    except:
        print('请输入数字！')
        continue
        
    if choice == 1:
        cultivate()
    elif choice == 2:
        rest()
    elif choice == 3:
        explore()
    elif choice == 4:
        print('感谢游玩！')
        break

if health <= 0:
    print('\n💀 游戏结束！你的生命值已耗尽。')
elif cultivation_level >= 10:
    print('\n🏆 恭喜！你已经成为一代宗师！')