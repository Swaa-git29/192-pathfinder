(() => {
    const canvas = document.getElementById('grid');
    const ctx = canvas.getContext('2d');
    let W, H, cols, rows, cellSize;
    let grid = [];
    let startPos = null, endPos = null;
    let tool = 'wall', algo = 'astar';
    let explored = [], path = [];
    let animIdx = 0, animating = false;

    const EMPTY = 0, WALL = 1, START = 2, END = 3;

    function resize() {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
        cellSize = Math.max(12, Math.min(20, Math.floor(W / 60)));
        cols = Math.floor(W / cellSize);
        rows = Math.floor(H / cellSize);
        initGrid();
    }

    function initGrid() {
        grid = Array.from({ length: rows }, () => Array(cols).fill(EMPTY));
        startPos = { r: Math.floor(rows / 2), c: 3 };
        endPos = { r: Math.floor(rows / 2), c: cols - 4 };
        grid[startPos.r][startPos.c] = START;
        grid[endPos.r][endPos.c] = END;
        explored = []; path = []; animIdx = 0;
    }

    function draw() {
        ctx.fillStyle = '#0a0a12';
        ctx.fillRect(0, 0, W, H);

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = c * cellSize, y = r * cellSize;
                const cell = grid[r][c];

                if (cell === WALL) {
                    ctx.fillStyle = '#334155';
                    ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
                } else if (cell === START) {
                    ctx.fillStyle = '#22c55e';
                    ctx.beginPath(); ctx.arc(x + cellSize/2, y + cellSize/2, cellSize * 0.35, 0, Math.PI * 2); ctx.fill();
                } else if (cell === END) {
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.arc(x + cellSize/2, y + cellSize/2, cellSize * 0.35, 0, Math.PI * 2); ctx.fill();
                }

                // Grid lines
                ctx.strokeStyle = 'rgba(255,255,255,0.015)';
                ctx.strokeRect(x, y, cellSize, cellSize);
            }
        }

        // Explored
        const showExplored = animating ? explored.slice(0, animIdx) : explored;
        showExplored.forEach(({r, c}) => {
            if (grid[r][c] !== START && grid[r][c] !== END) {
                ctx.fillStyle = 'rgba(59,130,246,0.15)';
                ctx.fillRect(c * cellSize + 1, r * cellSize + 1, cellSize - 2, cellSize - 2);
            }
        });

        // Path
        if (!animating || animIdx >= explored.length) {
            path.forEach(({r, c}, i) => {
                if (grid[r][c] !== START && grid[r][c] !== END) {
                    ctx.fillStyle = '#fbbf24';
                    ctx.fillRect(c * cellSize + 2, r * cellSize + 2, cellSize - 4, cellSize - 4);
                }
            });
        }

        if (animating) {
            animIdx += Math.max(1, Math.floor(explored.length / 60));
            if (animIdx >= explored.length) animating = false;
        }

        requestAnimationFrame(draw);
    }

    function heuristic(a, b) { return Math.abs(a.r - b.r) + Math.abs(a.c - b.c); }

    function findPath() {
        if (!startPos || !endPos) return;
        explored = []; path = [];
        const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
        const parent = Array.from({ length: rows }, () => Array(cols).fill(null));
        const gScore = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
        const fScore = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
        const startT = performance.now();

        if (algo === 'bfs') {
            const queue = [startPos];
            visited[startPos.r][startPos.c] = true;
            while (queue.length) {
                const cur = queue.shift();
                explored.push(cur);
                if (cur.r === endPos.r && cur.c === endPos.c) break;
                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                    const nr = cur.r + dr, nc = cur.c + dc;
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc] && grid[nr][nc] !== WALL) {
                        visited[nr][nc] = true;
                        parent[nr][nc] = cur;
                        queue.push({r: nr, c: nc});
                    }
                }
            }
        } else {
            // A* or Dijkstra
            const open = [startPos];
            gScore[startPos.r][startPos.c] = 0;
            fScore[startPos.r][startPos.c] = algo === 'astar' ? heuristic(startPos, endPos) : 0;

            while (open.length) {
                open.sort((a, b) => fScore[a.r][a.c] - fScore[b.r][b.c]);
                const cur = open.shift();
                if (visited[cur.r][cur.c]) continue;
                visited[cur.r][cur.c] = true;
                explored.push(cur);
                if (cur.r === endPos.r && cur.c === endPos.c) break;

                for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
                    const nr = cur.r + dr, nc = cur.c + dc;
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc] && grid[nr][nc] !== WALL) {
                        const tentG = gScore[cur.r][cur.c] + 1;
                        if (tentG < gScore[nr][nc]) {
                            gScore[nr][nc] = tentG;
                            fScore[nr][nc] = tentG + (algo === 'astar' ? heuristic({r:nr,c:nc}, endPos) : 0);
                            parent[nr][nc] = cur;
                            open.push({r: nr, c: nc});
                        }
                    }
                }
            }
        }

        // Reconstruct path
        let cur = endPos;
        while (cur && !(cur.r === startPos.r && cur.c === startPos.c)) {
            path.unshift(cur);
            cur = parent[cur.r][cur.c];
        }

        const elapsed = performance.now() - startT;
        document.getElementById('explored').textContent = explored.length;
        document.getElementById('path-len').textContent = path.length;
        document.getElementById('solve-time').textContent = elapsed.toFixed(1) + 'ms';

        animIdx = 0;
        animating = true;
    }

    function generateMaze() {
        initGrid();
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (Math.random() < 0.3 && !(r === startPos.r && c === startPos.c) && !(r === endPos.r && c === endPos.c)) {
                    grid[r][c] = WALL;
                }
            }
        }
    }

    // Drawing
    let drawing = false;
    canvas.addEventListener('pointerdown', (e) => { drawing = true; handleDraw(e); });
    canvas.addEventListener('pointermove', (e) => { if (drawing) handleDraw(e); });
    canvas.addEventListener('pointerup', () => { drawing = false; });

    function handleDraw(e) {
        const c = Math.floor(e.clientX / cellSize);
        const r = Math.floor(e.clientY / cellSize);
        if (r < 0 || r >= rows || c < 0 || c >= cols) return;

        if (tool === 'wall') { if (grid[r][c] === EMPTY) grid[r][c] = WALL; }
        else if (tool === 'erase') { if (grid[r][c] === WALL) grid[r][c] = EMPTY; }
        else if (tool === 'start') {
            if (startPos) grid[startPos.r][startPos.c] = EMPTY;
            startPos = { r, c }; grid[r][c] = START;
        }
        else if (tool === 'end') {
            if (endPos) grid[endPos.r][endPos.c] = EMPTY;
            endPos = { r, c }; grid[r][c] = END;
        }
        explored = []; path = [];
    }

    document.querySelectorAll('.fp-btn').forEach(b => {
        b.addEventListener('click', function() {
            document.querySelectorAll('.fp-btn').forEach(s => s.classList.remove('active'));
            this.classList.add('active');
            tool = this.dataset.tool;
        });
    });

    document.querySelectorAll('.fp-algo').forEach(b => {
        b.addEventListener('click', function() {
            document.querySelectorAll('.fp-algo').forEach(s => s.classList.remove('active'));
            this.classList.add('active');
            algo = this.dataset.algo;
        });
    });

    document.getElementById('btn-find').addEventListener('click', findPath);
    document.getElementById('btn-maze').addEventListener('click', generateMaze);
    document.getElementById('btn-clear').addEventListener('click', initGrid);

    const audio = document.getElementById('bg-audio');
    const audioBtn = document.getElementById('audio-toggle');
    let audioStarted = false;
    audioBtn.addEventListener('click', () => { if (!audioStarted) { audio.play().catch(()=>{}); audioStarted = true; } else { audio.paused ? audio.play() : audio.pause(); } audioBtn.classList.toggle('muted', audio.paused); });

    window.addEventListener('resize', resize);
    resize(); draw();
})();
