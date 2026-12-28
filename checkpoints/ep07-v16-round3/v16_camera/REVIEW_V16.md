# V16 二岛镜像和交接独立审查

**合并顺序**：第一组 main.patch / stage2_blocking.patch / walk.patch 以冻结V15为底。第二组 ramp/{mechanisms,stage2_blocking,main}.patch 以根已合并第一组的 v16_camera_candidate 为底，三份均精确无fuzz dry-run。不能将候选整文件覆盖roster其他工作。walk.js actorEye 仅真实角色profile.eye；roster保留自己的持久角色/碰撞数据并给现有角色相应眼高，不重复生成。main.js poses 的restorePOVArms/showActualPOVArm仅作用当前真实控制模型，合法真实hold且IK误差<.035才显示同源右手臂，恢复原mesh vis，不影响其余角色。

- A短镜真实头部−43°侧看改善面部反射（58–59/104表面点），腰夹仍0，双圆标直视/反射0；B同眼18°可拍中景、10°原夹特写保留，不声称完整脸光路。源脚、孔、有限镜、角色身份不变。镜面证据不是交接场景。
- 真实发送与接收分隔在原物理装置两端，而非一窗两人面对面。原Key2唯一源件仅193.4受理前可见，末25mm真槽刀片276射线0碰撞；194受理即进封闭传送，200确认。原native双手样本618点最大A1.91cm/B2.10cm。真实送件台脸/双手钥匙分别镜头，接收者镜头真实可见脸和握柄，不伪造另一侧同握同钥的单画面。
- 实际Cheng.eye=1.49m、Zhou.eye=1.53m。4组首人称手臂表面实际看到76/108、70/103、90/107、93/107，0落近裁剪，实际握柄可自然挡部分手。
- 真实1.32m×.70m缓坡保留原156mm垫高及原镜高；向船侧16cm真实趾板避免A握柄脚域越过垫面。Nav按24个物理派生斜面小格注册，并裁除坡下不可走底面。严格.25m支撑A1088/B1282连续步≤2.5cm，0水平误差、最大高度差29.08mm、所有实步甲板/坡面对真三角支撑0miss，实际握柄true并返岸。底部穿坡负测双面拒绝，v3变体完全不启用坡/垫、provider 66行稳定。
- ramp/generated_access_paths.json 为实际Nav 60Hz生成的真实步行样本（逐步地面光线交点校准脚点），岸→镜垫8.0808秒与原时长一致；A至实际柄.1496秒，B下坡绕至对侧柄3.1232秒，190.65起步→193.773握持，194受理前实际状态就位。B真实坡路线8个时刻身体/脚点24样本23可见。没有拓展正式规则。
- CPU第一组状态15/15、walk26 26/26、完整正式oracle 14380 ticks 6钥6越界1743.919秒。缓坡组状态15/15、R07 29/29，walk26和整场oracle最终见ramp/walk26.log、ramp/campaign.log。
- GPU在根代理运行，本代理未跑。qa_handoff_chain.py 接受 --html ACTUAL.html --lighting day --size 1600 1000 --all；第二组坡合并后再加 --ramp。day读取同目录ep07-lighting-v10.js并记录SHA，严格同光源对照。每张原生PNG验规则钟、同K2 UUID、A/B反射无K2、原周发送台有K2、原接收无K2、坡镜192秒无K2。最终应真实inspect生成图，不能把CPU样本当完整视觉通过。
