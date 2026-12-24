'use strict';

(() => {
  const AWARD_FILE_PREFIX = {
    distinguished: 'distinguished',
    excellent: 'excellent',
  };

  const AWARD_PDF_TITLE = {
    distinguished: '仲尼杰出教育奖',
    excellent: '仲尼优秀教育奖',
  };

  function currentLocator() {
    const award = document.body.dataset.award;
    const peers = [...document.querySelectorAll(`.bio[data-award="${award}"]`)];
    const stageIndex = Number(document.querySelector('#stage')?.dataset.teacher);

    let index = Number.isInteger(stageIndex) ? stageIndex : -1;
    if (!peers[index]) {
      const active = document.querySelector('.bio.is-current')
        || document.querySelector('.bio[aria-hidden="false"]');
      index = peers.indexOf(active);
    }
    if (index < 0 || !peers[index]) index = 0;

    const bio = peers[index];
    const name = bio.dataset.name
      || bio.querySelector('h2')?.textContent.trim()
      || '教师';
    const number = String(index + 1).padStart(2, '0');
    const prefix = AWARD_FILE_PREFIX[award] || 'distinguished';
    const awardTitle = AWARD_PDF_TITLE[award] || AWARD_PDF_TITLE.distinguished;

    return {
      award,
      index,
      name,
      url: `assets/teacher-pdf/${prefix}-${number}.pdf`,
      filename: `${number}_${name}_${awardTitle}_教学名片.pdf`,
    };
  }

  function downloadCurrentPdf() {
    const file = currentLocator();
    const link = document.createElement('a');
    link.href = file.url;
    link.download = file.filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return file;
  }

  window.teacherPDF = {
    current: currentLocator,
    download: downloadCurrentPdf,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('#pdf-export');
    if (!button) return;

    button.addEventListener('click', () => {
      try {
        downloadCurrentPdf();
      } catch (error) {
        console.error('打开 PDF 名片失败：', error);
        window.alert('暂时无法打开对应 PDF，请稍后重试。');
      }
    });
  });
})();
