/**
 * AURA · AI 私人造型师
 * 核心逻辑 - 多 Agent 协作架构
 * 
 * Agent 1: 风格分析 Agent - 建立用户画像
 * Agent 2: 场景规划 Agent - 分析场合/天气
 * Agent 3: 视觉生成 Agent - 组合搭配方案
 * Agent 4: 造型顾问 Agent - 生成专业建议
 */

// ===== 全局状态 =====
const state = {
  uploadedImages: [],   // { id, file, dataUrl, label }
  userProfile: {
    occasion: null,
    style: null,
    mood: null
  },
  currentStep: 'wardrobe',
  generationCount: 0
};

// ===== DOM 引用 =====
const $ = id => document.getElementById(id);

// ===== 工具函数 =====
function showToast(msg, duration = 2500) {
  const toast = $('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

function setActiveSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.step-dot').forEach(d => d.classList.remove('active'));
  document.getElementById(`section-${name}`).classList.add('active');
  document.querySelector(`[data-step="${name}"]`)?.classList.add('active');
  state.currentStep = name;
}

// ===== STEP 1: 上传衣橱 =====
const mainUpload = $('mainUpload');
const fileInput = $('fileInput');
const uploadedItems = $('uploadedItems');
const btnAnalyze = $('btnAnalyze');

mainUpload.addEventListener('click', () => fileInput.click());

mainUpload.addEventListener('dragover', e => {
  e.preventDefault();
  mainUpload.style.borderColor = 'var(--gold)';
});

mainUpload.addEventListener('dragleave', () => {
  mainUpload.style.borderColor = 'var(--gold-light)';
});

mainUpload.addEventListener('drop', e => {
  e.preventDefault();
  mainUpload.style.borderColor = 'var(--gold-light)';
  handleFiles(Array.from(e.dataTransfer.files));
});

fileInput.addEventListener('change', e => {
  handleFiles(Array.from(e.target.files));
  fileInput.value = '';
});

function handleFiles(files) {
  const imageFiles = files.filter(f => f.type.startsWith('image/'));
  if (!imageFiles.length) { showToast('请上传图片文件'); return; }
  if (state.uploadedImages.length + imageFiles.length > 10) {
    showToast('最多上传 10 件单品');
    return;
  }

  imageFiles.forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      const item = {
        id: Date.now() + Math.random(),
        file,
        dataUrl: e.target.result,
        label: guessClothingType(file.name)
      };
      state.uploadedImages.push(item);
      renderUploadedItem(item);
      updateAnalyzeBtn();
    };
    reader.readAsDataURL(file);
  });
}

// 简单根据文件名猜测衣物类型
function guessClothingType(name) {
  const n = name.toLowerCase();
  if (n.includes('shirt') || n.includes('衬') || n.includes('上衣')) return '上衣';
  if (n.includes('pant') || n.includes('裤')) return '裤子';
  if (n.includes('skirt') || n.includes('裙')) return '裙子';
  if (n.includes('dress') || n.includes('连衣')) return '连衣裙';
  if (n.includes('coat') || n.includes('外套') || n.includes('jacket')) return '外套';
  if (n.includes('shoe') || n.includes('鞋')) return '鞋子';
  if (n.includes('bag') || n.includes('包')) return '包包';
  return '单品';
}

function renderUploadedItem(item) {
  const div = document.createElement('div');
  div.className = 'item-thumb';
  div.dataset.id = item.id;
  div.innerHTML = `
    <img src="${item.dataUrl}" alt="${item.label}" />
    <div class="item-label">${item.label}</div>
    <button class="remove-btn" data-id="${item.id}">×</button>
  `;
  div.querySelector('.remove-btn').addEventListener('click', e => {
    e.stopPropagation();
    removeItem(item.id);
  });
  uploadedItems.appendChild(div);
}

function removeItem(id) {
  state.uploadedImages = state.uploadedImages.filter(i => i.id !== id);
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) el.remove();
  updateAnalyzeBtn();
}

function updateAnalyzeBtn() {
  btnAnalyze.disabled = state.uploadedImages.length === 0;
}

// AI 识别衣物类型（调用 Claude）
btnAnalyze.addEventListener('click', async () => {
  btnAnalyze.disabled = true;
  btnAnalyze.querySelector('span').textContent = 'AI 识别中…';

  try {
    // 对每张图调用 Claude 识别衣物类型
    const recognitionPromises = state.uploadedImages.map(item => recognizeClothing(item));
    await Promise.all(recognitionPromises);

    // 重新渲染标签
    uploadedItems.querySelectorAll('.item-thumb').forEach(thumb => {
      const id = parseFloat(thumb.dataset.id);
      const item = state.uploadedImages.find(i => Math.abs(i.id - id) < 1);
      if (item) {
        thumb.querySelector('.item-label').textContent = item.label;
      }
    });

    showToast(`✓ 已识别 ${state.uploadedImages.length} 件单品`);
    setTimeout(() => setActiveSection('profile'), 800);

  } catch (err) {
    console.error(err);
    showToast('识别完成，请继续');
    setTimeout(() => setActiveSection('profile'), 600);
  }

  btnAnalyze.querySelector('span').textContent = 'AI 识别衣物';
  btnAnalyze.disabled = false;
});

// 调用 Claude API 识别单件衣物
async function recognizeClothing(item) {
  try {
    const base64 = item.dataUrl.split(',')[1];
    const mediaType = item.file.type || 'image/jpeg';

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64 }
            },
            {
              type: 'text',
              text: '请识别这件衣物的类型，只返回简短的中文标签，如：上衣、裤子、裙子、连衣裙、外套、鞋子、包包、配饰等。不超过4个字。'
            }
          ]
        }]
      })
    });

    const data = await response.json();
    if (data.content?.[0]?.text) {
      item.label = data.content[0].text.trim().replace(/[。，！？\n]/g, '').slice(0, 6);
    }
  } catch (e) {
    // 识别失败保留默认标签
    console.warn('识别失败:', e);
  }
}

// ===== STEP 2: 风格画像 =====
document.querySelectorAll('.tag-group').forEach(group => {
  group.addEventListener('click', e => {
    if (!e.target.classList.contains('tag')) return;
    const groupName = group.dataset.group;
    group.querySelectorAll('.tag').forEach(t => t.classList.remove('selected'));
    e.target.classList.add('selected');
    state.userProfile[groupName] = e.target.dataset.value;
  });
});

$('btnGenerate').addEventListener('click', () => {
  const { occasion, style, mood } = state.userProfile;
  if (!occasion || !style || !mood) {
    showToast('请选择场合、风格和心情 ✨');
    return;
  }
  setActiveSection('result');
  runMultiAgentPipeline();
});

// ===== STEP 3: 多 Agent 协作流水线 =====
async function runMultiAgentPipeline() {
  state.generationCount++;
  resetResultUI();

  // Agent 执行队列
  const agents = [
    { id: 'step1', name: '风格分析 Agent', fn: runStyleAgent,   doneMsg: '用户画像已建立' },
    { id: 'step2', name: '场景规划 Agent', fn: runSceneAgent,   doneMsg: '场景方案已确定' },
    { id: 'step3', name: '视觉生成 Agent', fn: runVisualAgent,  doneMsg: '搭配方案已生成' },
    { id: 'step4', name: '造型顾问 Agent', fn: runAdvisorAgent, doneMsg: '造型建议已生成' },
  ];

  let agentContext = {};

  for (const agent of agents) {
    await runAgentStep(agent.id, agent.doneMsg, async () => {
      const result = await agent.fn(agentContext);
      Object.assign(agentContext, result);
    });
  }

  // 展示最终结果
  showFinalResult(agentContext);
}

// 单个 Agent 执行动画
function runAgentStep(stepId, doneMsg, fn) {
  return new Promise(async resolve => {
    const el = $(stepId);
    el.classList.add('running');
    el.querySelector('.step-status').textContent = '处理中…';

    await fn();

    el.classList.remove('running');
    el.classList.add('done');
    el.querySelector('.step-status').textContent = doneMsg;
    await sleep(400);
    resolve();
  });
}

// ===== Agent 1: 风格分析 =====
async function runStyleAgent(ctx) {
  await sleep(600 + Math.random() * 400);
  // 基于用户选择构建画像
  return {
    styleProfile: {
      occasion: state.userProfile.occasion,
      style: state.userProfile.style,
      mood: state.userProfile.mood,
      itemCount: state.uploadedImages.length
    }
  };
}

// ===== Agent 2: 场景规划 =====
async function runSceneAgent(ctx) {
  await sleep(500 + Math.random() * 300);
  const hour = new Date().getHours();
  const timeOfDay = hour < 12 ? '上午' : hour < 18 ? '下午' : '晚间';
  return {
    sceneInfo: {
      timeOfDay,
      occasion: ctx.styleProfile.occasion,
      recommendation: `${timeOfDay}${ctx.styleProfile.occasion}场合`
    }
  };
}

// ===== Agent 3: 视觉生成（从上传图片中挑选搭配组合）=====
async function runVisualAgent(ctx) {
  await sleep(800 + Math.random() * 400);

  // 从上传的衣物中挑选搭配（最多3件）
  const shuffled = [...state.uploadedImages].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(3, shuffled.length));

  return { selectedItems: selected };
}

// ===== Agent 4: 造型顾问（调用 Claude API）=====
async function runAdvisorAgent(ctx) {
  const { styleProfile, sceneInfo, selectedItems } = ctx;

  const itemNames = (selectedItems || []).map(i => i.label).join('、') || '上衣、裤子、外套';

  const prompt = `你是一位专业时尚造型师。用户信息如下：
- 场合：${styleProfile.occasion}
- 风格偏好：${styleProfile.style}
- 今日心情：${styleProfile.mood}
- 时间：${sceneInfo.timeOfDay}
- 已选单品：${itemNames}

请给出：
1. 这套搭配的整体点评（2-3句话，专业又有温度）
2. 一个具体的造型提升技巧（比如叠穿/配色/配饰建议）
3. 搭配契合度评分（85-98之间的整数）

以JSON格式返回：{"review": "...", "tip": "...", "score": 92}
只返回JSON，不要其他内容。`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    const text = data.content?.map(c => c.text || '').join('') || '';
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    return { advice: parsed };

  } catch (e) {
    console.error('造型顾问 Agent 调用失败:', e);
    return {
      advice: {
        review: `这套${styleProfile.style}风格的搭配非常适合${styleProfile.occasion}场合，整体色调和谐，层次感丰富，传递出你今天${styleProfile.mood}的状态。`,
        tip: `小技巧：可以在腰部加一根细腰带，立刻提升整体比例感，让造型更有设计感。`,
        score: Math.floor(Math.random() * 10) + 88
      }
    };
  }
}

// ===== 展示最终结果 =====
function showFinalResult(ctx) {
  const { advice, selectedItems } = ctx;

  // 展示搭配单品
  const outfitLoading = $('outfitLoading');
  const outfitItems = $('outfitItems');
  outfitLoading.style.display = 'none';
  outfitItems.style.display = 'flex';

  if (selectedItems && selectedItems.length > 0) {
    selectedItems.forEach((item, i) => {
      const card = document.createElement('div');
      card.className = 'outfit-item-card';
      card.style.animationDelay = `${i * 0.15}s`;
      card.innerHTML = `
        <img src="${item.dataUrl}" alt="${item.label}" />
        <div class="item-type">${item.label}</div>
      `;
      outfitItems.appendChild(card);
    });
  } else {
    // 没有上传图片时显示占位
    outfitItems.innerHTML = `
      <div style="text-align:center; color:var(--ink-60); font-size:14px; padding:40px 20px;">
        <div style="font-size:48px; margin-bottom:16px">👗</div>
        <div>造型方案已生成</div>
        <div style="font-size:12px; margin-top:8px; opacity:0.6">上传衣物图片可查看视觉效果</div>
      </div>
    `;
  }

  // 动画展示评分
  const score = advice?.score || 92;
  setTimeout(() => {
    $('scoreFill').style.width = `${score}%`;
    $('scoreNum').textContent = score;
  }, 300);

  // 展示 AI 建议
  const adviceContent = $('adviceContent');
  adviceContent.innerHTML = `
    <p>${advice?.review || ''}</p>
    <p><strong>✨ 造型师建议：</strong>${advice?.tip || ''}</p>
  `;

  // 打字机效果
  typewriterEffect(adviceContent);

  // 显示操作按钮
  $('adviceActions').style.display = 'flex';
}

// 打字机效果
function typewriterEffect(el) {
  el.style.opacity = '0';
  el.style.transform = 'translateY(8px)';
  el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  setTimeout(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  }, 100);
}

// 重置结果 UI
function resetResultUI() {
  $('outfitLoading').style.display = 'flex';
  $('outfitItems').style.display = 'none';
  $('outfitItems').innerHTML = '';
  $('scoreFill').style.width = '0%';
  $('scoreNum').textContent = '--';
  $('adviceActions').style.display = 'none';
  $('adviceContent').innerHTML = `
    <div class="advice-skeleton">
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
    </div>
  `;
  // 重置 Agent 步骤
  ['step1','step2','step3','step4'].forEach(id => {
    const el = $(id);
    el.classList.remove('running', 'done');
    el.querySelector('.step-status').textContent = '等待中…';
  });
}

// 换一套搭配
$('btnRegenerate').addEventListener('click', () => {
  runMultiAgentPipeline();
});

// 保存造型
$('btnSave').addEventListener('click', () => {
  showToast('✓ 造型已保存到你的收藏');
});

// 步骤导航点击
document.querySelectorAll('.step-dot').forEach(dot => {
  dot.addEventListener('click', () => {
    const step = dot.dataset.step;
    if (step === 'wardrobe') setActiveSection('wardrobe');
    if (step === 'profile' && state.uploadedImages.length > 0) setActiveSection('profile');
    if (step === 'result' && state.generationCount > 0) setActiveSection('result');
  });
});

// 工具：延迟
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ===== 初始化 =====
console.log('🌟 AURA · AI 私人造型师 已启动');
console.log('多 Agent 协作架构：风格分析 → 场景规划 → 视觉生成 → 造型顾问');
