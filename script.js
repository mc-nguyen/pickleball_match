// ========== LOGIC CHIA ĐỘI & XẾP SÂN ==========
(function () {
    // ===== STATE =====
    let players = [];
    let leftoverPlayers = [];

    const STORAGE_KEY = 'pickleball_players_v2';
    const LEFTOVER_KEY = 'pickleball_leftover_v2';

    // ===== DOM =====
    const playerNameInput = document.getElementById('playerNameInput');
    const addPlayerBtn = document.getElementById('addPlayerBtn');
    const playerListContainer = document.getElementById('playerListContainer');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const playerCountDisplay = document.getElementById('playerCountDisplay');
    const numCourtsInput = document.getElementById('numCourts');
    const playersPerCourtSelect = document.getElementById('playersPerCourt');
    const assignCourtsBtn = document.getElementById('assignCourtsBtn');
    const courtResultSection = document.getElementById('courtResultSection');
    const courtsContainer = document.getElementById('courtsContainer');
    const leftoverSection = document.getElementById('leftoverSection');
    const leftoverList = document.getElementById('leftoverList');
    const toast = document.getElementById('toast');

    // ===== TOAST =====
    let toastTimer = null;
    function showToast(message, isWarning = false) {
        if (toastTimer) clearTimeout(toastTimer);
        toast.textContent = message;
        toast.className = 'toast show';
        if (isWarning) toast.classList.add('warning');
        toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 2000);
    }

    // ===== STORAGE =====
    function saveData() {
        try {
            const data = JSON.stringify(players);
            localStorage.setItem(STORAGE_KEY, data);
            localStorage.setItem(LEFTOVER_KEY, JSON.stringify(leftoverPlayers));
            console.log('✅ Đã lưu:', players.length, 'người chơi');
        } catch (e) {
            console.error('❌ Lỗi lưu:', e);
            showToast('⚠️ Không thể lưu dữ liệu', true);
        }
    }

    function loadData() {
        try {
            const savedPlayers = localStorage.getItem(STORAGE_KEY);
            console.log('📂 Dữ liệu thô từ storage:', savedPlayers);

            if (savedPlayers && savedPlayers !== '[]') {
                const parsed = JSON.parse(savedPlayers);
                console.log('📂 Đã parse:', parsed);

                if (Array.isArray(parsed) && parsed.length > 0) {
                    players = parsed;
                    console.log('✅ Loaded players:', players);
                }
            }

            const savedLeftover = localStorage.getItem(LEFTOVER_KEY);
            if (savedLeftover) {
                leftoverPlayers = JSON.parse(savedLeftover);
            }

            return players.length > 0;
        } catch (e) {
            console.error('❌ Lỗi load:', e);
            return false;
        }
    }

    // ===== ESCAPE HTML =====
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ===== RENDER =====
    function renderPlayerList() {
        console.log('🔄 Render player list, players:', players);

        playerListContainer.innerHTML = '';

        if (!players || players.length === 0) {
            playerListContainer.innerHTML = '<p class="hint-empty">👥 Chưa có người chơi nào.</p>';
        } else {
            players.forEach((player, index) => {
                const chip = document.createElement('div');
                chip.className = 'player-chip';
                chip.innerHTML = `
          <span class="player-name" title="${escapeHTML(player)}">${escapeHTML(player)}</span>
          <button class="chip-remove" data-index="${index}" aria-label="Xóa ${escapeHTML(player)}">✕</button>
        `;
                playerListContainer.appendChild(chip);
            });

            // Gắn event cho nút xóa
            playerListContainer.querySelectorAll('.chip-remove').forEach(btn => {
                btn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    const index = parseInt(this.getAttribute('data-index'));
                    if (!isNaN(index) && index >= 0 && index < players.length) {
                        const removedName = players[index];
                        players.splice(index, 1);
                        leftoverPlayers = leftoverPlayers.filter(p => p !== removedName);
                        renderPlayerList();
                        saveData();
                        showToast(`🗑️ Đã xóa "${removedName}"`);
                    }
                });
            });
        }

        playerCountDisplay.textContent = `${players.length} người chơi`;
        console.log('✅ Render xong, count:', players.length);
    }

    // ===== ADD PLAYER =====
    function addPlayer() {
        const name = playerNameInput.value.trim();

        if (!name) {
            showToast('⚠️ Vui lòng nhập tên', true);
            playerNameInput.focus();
            return;
        }

        // Kiểm tra trùng (không phân biệt hoa thường)
        const isDuplicate = players.some(p => p.toLowerCase() === name.toLowerCase());
        if (isDuplicate) {
            showToast('⛔ Tên này đã có rồi', true);
            playerNameInput.value = '';
            playerNameInput.focus();
            return;
        }

        players.push(name);
        console.log('➕ Đã thêm:', name, '| Tổng:', players.length);

        playerNameInput.value = '';
        playerNameInput.focus();

        renderPlayerList();
        saveData();
        showToast(`✅ Đã thêm "${name}"`);
    }

    // ===== CLEAR ALL =====
    function clearAll() {
        if (players.length === 0) {
            showToast('📭 Danh sách đã trống', true);
            return;
        }

        if (confirm('Bạn có chắc muốn xóa TẤT CẢ người chơi?')) {
            players = [];
            leftoverPlayers = [];
            renderPlayerList();
            courtResultSection.classList.remove('visible');
            saveData();
            showToast('🗑️ Đã xóa tất cả');
        }
    }

    // ===== SHUFFLE =====
    function shuffleArray(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // ===== ASSIGN COURTS =====
    function assignCourts() {
        if (players.length === 0) {
            showToast('❌ Thêm ít nhất 1 người chơi', true);
            return;
        }

        const numCourts = parseInt(numCourtsInput.value) || 2;
        const perCourt = parseInt(playersPerCourtSelect.value) || 4;
        const maxPlayers = numCourts * perCourt;

        // Gộp người lẻ cũ lên đầu
        let pool = [...players];

        if (leftoverPlayers.length > 0) {
            const leftoverInPool = leftoverPlayers.filter(p => pool.includes(p));
            const others = pool.filter(p => !leftoverInPool.includes(p));
            pool = [...shuffleArray(leftoverInPool), ...shuffleArray(others)];
        } else {
            pool = shuffleArray(pool);
        }

        const playersOnCourt = pool.slice(0, maxPlayers);
        const leftover = pool.slice(maxPlayers);

        // Render courts
        courtsContainer.innerHTML = '';
        let idx = 0;

        for (let c = 1; c <= numCourts; c++) {
            const courtPlayers = playersOnCourt.slice(idx, idx + perCourt);
            idx += perCourt;

            const card = document.createElement('div');
            card.className = 'court-card';

            // Title
            const title = document.createElement('div');
            title.className = 'court-title';
            title.textContent = `🏟️ Sân ${c}`;
            card.appendChild(title);

            const list = document.createElement('ul');
            list.className = 'court-members';

            if (perCourt === 4 && courtPlayers.length >= 2) {
                // Chia 2 đội
                const half = Math.ceil(courtPlayers.length / 2);
                const teamA = courtPlayers.slice(0, half);
                const teamB = courtPlayers.slice(half);

                [teamA, teamB].forEach((team, ti) => {
                    const div = document.createElement('div');
                    div.className = 'court-pair';
                    div.innerHTML = `<span class="pair-label">${ti === 0 ? '🔵 Đội A' : '🔴 Đội B'}</span>`;
                    team.forEach(p => {
                        const li = document.createElement('li');
                        li.textContent = p;
                        div.appendChild(li);
                    });
                    list.appendChild(div);
                });
            } else {
                courtPlayers.forEach(p => {
                    const li = document.createElement('li');
                    li.textContent = p;
                    list.appendChild(li);
                });
            }

            card.appendChild(list);

            // Thiếu người
            if (courtPlayers.length < perCourt) {
                const warn = document.createElement('p');
                warn.style.cssText = 'color:#b64516;font-size:0.75rem;margin-top:0.4rem;font-weight:600;';
                warn.textContent = `⚠️ Thiếu ${perCourt - courtPlayers.length} người`;
                card.appendChild(warn);
            }

            courtsContainer.appendChild(card);
        }

        // Leftover
        if (leftover.length > 0) {
            leftoverSection.style.display = 'block';
            leftoverList.innerHTML = leftover.map(p =>
                `<span class="leftover-item">${escapeHTML(p)}</span>`
            ).join('');
        } else {
            leftoverSection.style.display = 'none';
        }

        leftoverPlayers = [...leftover];
        saveData();

        courtResultSection.classList.add('visible');
        showToast(`🎾 Đã xếp ${playersOnCourt.length} người / ${numCourts} sân`);

        // Scroll đến kết quả
        setTimeout(() => {
            courtResultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
    }

    // ===== EVENTS =====
    addPlayerBtn.addEventListener('click', addPlayer);

    playerNameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addPlayer();
        }
    });

    clearAllBtn.addEventListener('click', clearAll);
    assignCourtsBtn.addEventListener('click', assignCourts);

    // ===== INIT =====
    console.log('🚀 Khởi tạo app...');
    console.log('📦 localStorage available:', typeof localStorage !== 'undefined');

    const hasData = loadData();
    console.log('📂 Has saved data:', hasData);

    renderPlayerList();
    courtResultSection.classList.remove('visible');

    if (hasData) {
        setTimeout(() => {
            showToast(`📂 Đã tải ${players.length} người chơi`);
        }, 500);
    }

    // Debug: log ra storage hiện tại
    console.log('🔍 Current localStorage:', {
        players: localStorage.getItem(STORAGE_KEY),
        leftover: localStorage.getItem(LEFTOVER_KEY)
    });
})();