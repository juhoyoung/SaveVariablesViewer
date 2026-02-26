const preElement = document.querySelector('pre');

if (preElement) {
    const originalText = preElement.textContent;
    let originalLines = originalText.split('\n');
    
    const style = document.createElement('style');
    style.textContent = `
        body { margin: 0; }
        
        #sticky-header {
            position: sticky;
            top: 0;
            background-color: rgba(30, 30, 30, 0.95);
            backdrop-filter: blur(5px);
            z-index: 1000;
            padding: 20px 30px 15px 30px;
            border-bottom: 1px solid #3c3c3c;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            box-shadow: 0 4px 10px rgba(0,0,0,0.5);
        }

        .tree-row {
            display: flex;
            align-items: center;
            padding: 4px 6px;
            margin: 2px 0;
            border-radius: 4px;
            transition: background 0.1s;
        }
        .tree-row:hover { background: #2a2d2e; }
        
        .node-row { cursor: pointer; }
        .node-row:hover { background: #37373d; }
        
        .edit-input {
            background: transparent;
            border: 1px dashed transparent;
            font-family: Consolas, monospace;
            font-size: 14px;
            padding: 2px 4px;
            border-radius: 3px;
            outline: none;
            min-width: 10px; /* 최소 너비 보장 */
        }
        .edit-input:hover { border: 1px dashed #666; background: #2a2d2e; }
        .edit-input:focus { border: 1px solid #007acc; background: #1e1e1e; cursor: text; }
        
        .node-input { color: #ce9178; font-weight: bold; }
        .key-input { color: #9cdcfe; }
        .val-input { color: #b5cea8; }
        
        .del-btn {
            background: transparent; border: none; color: #f48771; font-size: 14px;
            cursor: pointer; padding: 2px 6px; margin-left: auto; border-radius: 3px;
            opacity: 0; transition: opacity 0.2s;
            flex-shrink: 0;
        }
        .tree-row:hover .del-btn { opacity: 1; }
        .del-btn:hover { background: #f48771; color: white; }
        
        .search-highlight { background-color: #062f4a !important; }
        
        .hdr-btn {
            padding: 6px 12px;
            background: #4d4d4d;
            color: white;
            border: none;
            border-radius: 3px;
            cursor: pointer;
        }
        .hdr-btn:hover { background: #5a5a5a; }
        .hdr-btn:active { background: #404040; }

        .flex-spacer {
            flex-grow: 1;
            min-height: 24px;
            cursor: pointer;
        }
        
        /* 텍스트 너비 측정을 위한 투명 줄자 */
        #text-measurer {
            position: absolute;
            visibility: hidden;
            height: auto;
            width: auto;
            white-space: pre;
            font-family: Consolas, monospace;
            font-size: 14px;
        }
    `;
    document.head.appendChild(style);

    document.body.innerHTML = '';
    document.body.style.backgroundColor = '#1e1e1e';
    document.body.style.color = '#d4d4d4';
    document.body.style.fontFamily = 'Consolas, monospace';
    document.body.style.fontSize = '14px';

    // 텍스트 너비 측정기(줄자)를 화면에 보이지 않게 추가
    const textMeasurer = document.createElement('span');
    textMeasurer.id = 'text-measurer';
    document.body.appendChild(textMeasurer);

    const header = document.createElement('div');
    header.id = 'sticky-header';
    header.innerHTML = `
        <div>
            <h2 style="color:#569cd6; margin-top:0; margin-bottom:10px;">LUA 고급 에디터</h2>
            <div style="display: flex; gap: 8px; align-items: center;">
                <input type="text" id="searchInput" placeholder="검색어 입력 (Ctrl+F)" style="padding:6px; background:#252526; color:#d4d4d4; border:1px solid #3c3c3c; border-radius:3px; width:200px; font-family:Consolas, monospace;">
                <button id="searchBtn" class="hdr-btn">검색</button>
                <button id="prevBtn" class="hdr-btn" title="이전 결과 (Shift + Enter)">이전</button>
                <button id="nextBtn" class="hdr-btn" title="다음 결과 (Enter)">다음</button>
                <span id="searchStatus" style="color:#808080; font-size:12px; min-width:60px; text-align:center;"></span>
            </div>
        </div>
        <div style="text-align: right;">
            <p style="color:#808080; font-size:12px; margin:0 0 10px 0;">항목 클릭 시 접기/펼치기. 텍스트 수정 가능.</p>
            <button id="saveBtn" style="padding:10px 20px; background:#0e639c; color:white; border:none; border-radius:5px; cursor:pointer; font-weight:bold;">
                💾 수정된 파일 다운로드
            </button>
        </div>
    `;
    document.body.appendChild(header);

    const treeContainer = document.createElement('div');
    treeContainer.style.padding = '20px 30px 40px 30px';
    document.body.appendChild(treeContainer);

    let root = { name: "Root", children: [], isNode: true, startIdx: -1, endIdx: -1 };
    
    function parseToTree() {
        root = { name: "Root", children: [], isNode: true, startIdx: -1, endIdx: -1 };
        const stack = [root];

        for (let i = 0; i < originalLines.length; i++) {
            if (originalLines[i] === null) continue;
            
            let line = originalLines[i];
            let trimLine = line.trim();
            
            if (!trimLine || trimLine.startsWith('--')) continue;

            let current = stack[stack.length - 1];

            if (trimLine.endsWith('{')) {
                let rawName = trimLine.replace(/\s*=\s*\{$/, '').trim();
                if (!rawName || rawName === '{') rawName = "Table";
                
                let newNode = { name: rawName, children: [], isNode: true, startIdx: i, endIdx: -1, originalLine: line };
                current.children.push(newNode);
                stack.push(newNode);
            } else if (trimLine === '},' || trimLine === '}') {
                if (stack.length > 1) {
                    let closedNode = stack.pop();
                    closedNode.endIdx = i;
                }
            } else {
                current.children.push({ name: trimLine, isNode: false, lineIndex: i, originalLine: line });
            }
        }
    }

    parseToTree();

    let searchableItems = [];

    function deleteLines(start, end) {
        if (!confirm('해당 항목과 하위 데이터가 모두 삭제됩니다. 계속하시겠습니까?')) return false;
        for (let i = start; i <= end; i++) originalLines[i] = null;
        return true;
    }

    // 🌟 핵심 해결 로직: 숨겨진 span에 텍스트를 넣어서 실제 픽셀 너비를 구한 뒤 적용
    function syncInputWidth(input) {
        textMeasurer.textContent = input.value || ' '; // 비어있으면 공백 하나의 크기로
        // 좌우 패딩값(8px)과 약간의 여유 공간(2px)을 더해줌
        input.style.width = (textMeasurer.offsetWidth + 10) + 'px';
    }

    function createTreeView(node, expandParentFn) {
        const ul = document.createElement('ul');
        ul.style.listStyleType = 'none';
        ul.style.paddingLeft = '20px';
        ul.style.margin = '0';

        for (const child of node.children) {
            const li = document.createElement('li');

            if (child.isNode) {
                const row = document.createElement('div');
                row.className = 'tree-row node-row';

                const toggleBtn = document.createElement('span');
                toggleBtn.textContent = '▶ ';
                toggleBtn.style.color = '#808080';
                toggleBtn.style.fontSize = '12px';
                toggleBtn.style.marginRight = '8px';

                const nodeInput = document.createElement('input');
                nodeInput.type = 'text';
                nodeInput.value = child.name;
                nodeInput.className = 'edit-input node-input';
                
                // 렌더링 직후 한 번 맞춰주고, 입력할 때마다 다시 맞춤
                setTimeout(() => syncInputWidth(nodeInput), 0);
                nodeInput.addEventListener('input', function() {
                    syncInputWidth(this);
                    let indent = child.originalLine.match(/^\s*/)[0];
                    originalLines[child.startIdx] = indent + this.value + ' = {';
                });

                nodeInput.onclick = (e) => e.stopPropagation();

                const spacer = document.createElement('div');
                spacer.className = 'flex-spacer';

                const delBtn = document.createElement('button');
                delBtn.className = 'del-btn';
                delBtn.textContent = '🗑️';
                delBtn.title = '이 항목과 하위 데이터 일괄 삭제';
                delBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (deleteLines(child.startIdx, child.endIdx)) li.remove();
                };

                row.appendChild(toggleBtn);
                row.appendChild(nodeInput);
                row.appendChild(spacer);
                row.appendChild(delBtn);

                const childUl = createTreeView(child, () => {
                    if (expandParentFn) expandParentFn();
                    childUl.style.display = 'block';
                    toggleBtn.textContent = '▼ ';
                });
                
                childUl.style.borderLeft = '1px dashed #404040';
                childUl.style.marginLeft = '5px';
                childUl.style.display = 'none';

                row.onclick = () => {
                    const isHidden = childUl.style.display === 'none';
                    childUl.style.display = isHidden ? 'block' : 'none';
                    toggleBtn.textContent = isHidden ? '▼ ' : '▶ ';
                };

                li.appendChild(row);
                li.appendChild(childUl);
                
                searchableItems.push({ text: child.name, element: row, expand: expandParentFn });
            } else {
                const row = document.createElement('div');
                row.className = 'tree-row';

                let parts = child.name.split('=');
                if (parts.length >= 2) {
                    let key = parts[0].trim();
                    let val = parts.slice(1).join('=').trim().replace(/,$/, '');
                    
                    const keyInput = document.createElement('input');
                    keyInput.type = 'text';
                    keyInput.value = key;
                    keyInput.className = 'edit-input key-input';
                    
                    const eqSpan = document.createElement('span');
                    eqSpan.textContent = '=';
                    eqSpan.style.color = '#d4d4d4';
                    eqSpan.style.margin = '0 8px';
                    
                    const valInput = document.createElement('input');
                    valInput.type = 'text';
                    valInput.value = val;
                    valInput.className = 'edit-input val-input';

                    setTimeout(() => {
                        syncInputWidth(keyInput);
                        syncInputWidth(valInput);
                    }, 0);

                    const updateLine = () => {
                        syncInputWidth(keyInput);
                        syncInputWidth(valInput);
                        let indent = child.originalLine.match(/^\s*/)[0];
                        let comma = child.originalLine.trim().endsWith(',') ? ',' : '';
                        originalLines[child.lineIndex] = indent + keyInput.value + ' = ' + valInput.value + comma;
                    };

                    keyInput.addEventListener('input', updateLine);
                    valInput.addEventListener('input', updateLine);

                    const spacer = document.createElement('div');
                    spacer.className = 'flex-spacer';

                    const delBtn = document.createElement('button');
                    delBtn.className = 'del-btn';
                    delBtn.textContent = '🗑️';
                    delBtn.title = '이 항목 삭제';
                    delBtn.onclick = () => {
                        if (deleteLines(child.lineIndex, child.lineIndex)) li.remove();
                    };

                    row.appendChild(keyInput);
                    row.appendChild(eqSpan);
                    row.appendChild(valInput);
                    row.appendChild(spacer);
                    row.appendChild(delBtn);
                } else {
                    const simpleInput = document.createElement('input');
                    simpleInput.type = 'text';
                    simpleInput.value = child.name.replace(/,$/, '');
                    simpleInput.className = 'edit-input val-input';
                    
                    setTimeout(() => syncInputWidth(simpleInput), 0);
                    simpleInput.addEventListener('input', function() {
                        syncInputWidth(this);
                        let indent = child.originalLine.match(/^\s*/)[0];
                        let comma = child.originalLine.trim().endsWith(',') ? ',' : '';
                        originalLines[child.lineIndex] = indent + this.value + comma;
                    });
                    
                    const spacer = document.createElement('div');
                    spacer.className = 'flex-spacer';

                    const delBtn = document.createElement('button');
                    delBtn.className = 'del-btn';
                    delBtn.textContent = '🗑️';
                    delBtn.onclick = () => {
                        if (deleteLines(child.lineIndex, child.lineIndex)) li.remove();
                    };
                    
                    row.appendChild(simpleInput);
                    row.appendChild(spacer);
                    row.appendChild(delBtn);
                }

                li.appendChild(row);
                searchableItems.push({ text: child.originalLine || child.name, element: row, expand: expandParentFn });
            }
            ul.appendChild(li);
        }
        return ul;
    }

    if (root.children.length > 0) {
        treeContainer.appendChild(createTreeView(root.children[0], null));
    }

    let matches = [];
    let currentMatchIdx = -1;
    let lastHighlight = null;
    let lastQuery = '';

    function executeSearch(isNext = true) {
        const query = document.getElementById('searchInput').value.toLowerCase();
        
        if (!query) {
            if (lastHighlight) lastHighlight.classList.remove('search-highlight');
            matches = [];
            currentMatchIdx = -1;
            lastQuery = '';
            document.getElementById('searchStatus').textContent = '';
            return;
        }

        if (query !== lastQuery || matches.length === 0) {
            if (lastHighlight) lastHighlight.classList.remove('search-highlight');
            lastQuery = query;
            matches = searchableItems.filter(item => item.text.toLowerCase().includes(query) && item.element.parentElement !== null);
            currentMatchIdx = -1; 
        }

        if (matches.length === 0) {
            document.getElementById('searchStatus').textContent = '결과 없음';
            return;
        }

        if (lastHighlight) lastHighlight.classList.remove('search-highlight');

        if (isNext) {
            currentMatchIdx = (currentMatchIdx + 1) % matches.length;
        } else {
            currentMatchIdx = (currentMatchIdx - 1 + matches.length) % matches.length;
        }

        const match = matches[currentMatchIdx];

        if (match.expand) match.expand();

        match.element.classList.add('search-highlight');
        match.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        lastHighlight = match.element;
        document.getElementById('searchStatus').textContent = `${currentMatchIdx + 1} / ${matches.length}`;
    }

    document.getElementById('searchBtn').onclick = () => executeSearch(true);
    document.getElementById('nextBtn').onclick = () => executeSearch(true);
    document.getElementById('prevBtn').onclick = () => executeSearch(false);
    
    const searchInput = document.getElementById('searchInput');
    searchInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault(); 
            executeSearch(!e.shiftKey);
        }
    };

    document.addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
            e.preventDefault(); 
            searchInput.focus();
            searchInput.select();
        }
    });

    document.getElementById('saveBtn').onclick = () => {
        const modifiedText = originalLines.filter(line => line !== null).join('\n');
        const blob = new Blob([modifiedText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        
        let fileName = decodeURIComponent(window.location.pathname.split('/').pop());
        a.download = "Edited_" + fileName;
        
        a.click();
        URL.revokeObjectURL(url);
    };
}