<template>
  <div class="page-shell profile-page">
    <PageHeader
      eyebrow="ACCOUNT"
      title="个人设置"
      description="查看账号信息和可用模块；修改密码后，所有旧登录凭证会立即失效。"
    />

    <div class="profile-grid">
      <section class="surface-card profile-card">
        <div class="profile-head">
          <span class="profile-avatar">{{ avatarText }}</span>
          <div>
            <span class="card-kicker">ACCOUNT PROFILE</span>
            <h2>{{ user.username || '—' }}</h2>
            <p>{{ roleText }}</p>
          </div>
        </div>
        <dl class="profile-list">
          <div><dt>账号</dt><dd>{{ user.username || '—' }}</dd></div>
          <div><dt>角色</dt><dd>{{ roleText }}</dd></div>
          <div><dt>状态</dt><dd>启用</dd></div>
        </dl>
        <div class="module-block">
          <span class="card-kicker">AVAILABLE MODULES</span>
          <div v-if="modules.length" class="module-tags">
            <el-tag v-for="module in modules" :key="module.code" effect="plain" round>{{ module.name }}</el-tag>
          </div>
          <p v-else class="muted">当前账号由管理员分配模块。</p>
        </div>
      </section>

      <section class="surface-card password-card">
        <header class="card-head">
          <div>
            <span class="card-kicker">CHANGE PASSWORD</span>
            <h2>修改密码</h2>
            <p>修改成功后需要重新登录，旧 Token 会被吊销。</p>
          </div>
        </header>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="password-form">
          <el-form-item label="当前密码" prop="currentPassword">
            <el-input v-model="form.currentPassword" type="password" show-password autocomplete="current-password" />
          </el-form-item>
          <el-form-item label="新密码" prop="newPassword">
            <el-input v-model="form.newPassword" type="password" show-password autocomplete="new-password" />
          </el-form-item>
          <el-form-item label="确认新密码" prop="confirmPassword">
            <el-input v-model="form.confirmPassword" type="password" show-password autocomplete="new-password" />
          </el-form-item>
          <el-button type="primary" :loading="saving" @click="submit">保存新密码</el-button>
        </el-form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import PageHeader from '@/components/PageHeader.vue'
import { changePassword, getMe } from '@/api/profile'
import { clearSession, getCurrentUser, setCurrentUser } from '@/utils/auth'

const router = useRouter()
const user = ref(getCurrentUser() || {})
const formRef = ref(null)
const saving = ref(false)
const form = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })

const modules = computed(() => user.value.modules || [])
const roleText = computed(() => (user.value.role === 'boss' ? '管理员' : '普通员工'))
const avatarText = computed(() => String(user.value.username || 'U').slice(0, 1).toUpperCase())

const rules = {
  currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 8, max: 128, message: '新密码至少 8 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator(_rule, value, callback) {
        if (value === form.newPassword) callback()
        else callback(new Error('两次输入的新密码不一致'))
      },
      trigger: 'blur',
    },
  ],
}

async function submit() {
  if (!formRef.value || saving.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  saving.value = true
  try {
    await changePassword({
      current_password: form.currentPassword,
      new_password: form.newPassword,
    })
    ElMessage.success('密码已修改，请使用新密码重新登录')
    clearSession()
    await router.replace({ name: 'Login' })
  } catch {
    // 错误提示由 Axios 拦截器处理。
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    const me = await getMe()
    user.value = me
    setCurrentUser(me)
  } catch {
    // 保持本地缓存信息。
  }
})
</script>

<style scoped>
.profile-page { padding-bottom: 12px; }

.profile-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 16px;
}

.profile-card,
.password-card {
  padding: 22px;
}

.profile-head {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--erp-line);
}

.profile-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 16px;
  color: #fff;
  background: var(--erp-green);
  font-size: 20px;
  font-weight: 700;
}

.profile-head h2 {
  margin: 3px 0;
  color: var(--erp-ink);
  font-size: 19px;
}

.profile-head p {
  margin: 0;
  color: var(--erp-muted);
  font-size: 11px;
}

.card-kicker {
  color: var(--erp-muted);
  font-size: 9px;
  letter-spacing: 0.13em;
}

.profile-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin: 12px 0 18px;
}

.profile-list div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid #f1f3ed;
  font-size: 12px;
}

.profile-list dt { color: var(--erp-muted); }
.profile-list dd { margin: 0; color: var(--erp-ink); font-weight: 600; }

.module-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 9px;
}

.muted { color: var(--erp-muted); font-size: 11px; }

.card-head h2 {
  margin: 4px 0;
  color: var(--erp-ink);
  font-size: 16px;
}

.card-head p {
  margin: 0;
  color: var(--erp-muted);
  font-size: 10.5px;
}

.password-form {
  max-width: 460px;
  margin-top: 18px;
}

@media (max-width: 900px) {
  .profile-grid { grid-template-columns: 1fr; }
}
</style>
