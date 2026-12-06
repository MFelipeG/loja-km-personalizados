var CLOUD_KEY = 'km-cloud-db-2026-pt';
var FOLDER_NAME = 'KM Personalizados - Banco de Dados';
var FILE_NAME = 'km_personalizados_db.json';

function getOrCreateDbFolder() {
  var folders = DriveApp.getFoldersByName(FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(FOLDER_NAME);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';
    var key = (e && e.parameter && e.parameter.key) ? e.parameter.key : '';

    if (key !== CLOUD_KEY) {
      return jsonResponse({ success: false, error: 'Chave inválida' });
    }

    if (action === 'status') {
      var remainingQuota = null;
      try {
        remainingQuota = MailApp.getRemainingDailyQuota();
      } catch (quotaErr) {}
      return jsonResponse({
        success: true,
        active: true,
        service: 'Google Drive Cloud DB & Email',
        emailEnabled: remainingQuota !== null,
        remainingDailyQuota: remainingQuota
      });
    }

    if (action === 'emailQuota') {
      var quota = MailApp.getRemainingDailyQuota();
      return jsonResponse({
        success: true,
        emailEnabled: true,
        remainingDailyQuota: quota
      });
    }

    if (action === 'loadDb') {
      var folder = getOrCreateDbFolder();
      var files = folder.getFilesByName(FILE_NAME);
      if (!files.hasNext()) {
        return jsonResponse({ success: true, empty: true });
      }
      var file = files.next();
      var content = file.getBlob().getDataAsString('UTF-8');
      if (!content || !content.trim()) {
        return jsonResponse({ success: true, empty: true });
      }
      return jsonResponse({ success: true, db: JSON.parse(content) });
    }

    return jsonResponse({ success: false, error: 'Ação desconhecida' });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // 1. Banco de Dados Permanente no Google Drive (Depoimentos, Fotos, Embalagens, Pedidos e Configurações)
    if (data && data.action === 'saveDb') {
      if (data.key !== CLOUD_KEY) {
        return jsonResponse({ success: false, error: 'Chave inválida' });
      }
      var folder = getOrCreateDbFolder();
      var files = folder.getFilesByName(FILE_NAME);
      var jsonStr = JSON.stringify(data.db);

      if (files.hasNext()) {
        var file = files.next();
        file.setContent(jsonStr);
      } else {
        folder.createFile(FILE_NAME, jsonStr, MimeType.PLAIN_TEXT);
      }

      return jsonResponse({ success: true, savedAt: new Date().toISOString() });
    }

    // 2. Envio Direto de E-mails pelo Painel Admin (Promoções, Rastreio, Avisos)
    if (data && data.action === 'sendEmail') {
      if (data.key !== CLOUD_KEY) {
        return jsonResponse({ success: false, error: 'Chave inválida' });
      }
      if (!data.to || !data.subject) {
        return jsonResponse({ success: false, error: 'Destinatário e assunto são obrigatórios.' });
      }
      var mailOptions = {
        to: String(data.to).trim(),
        subject: String(data.subject).trim(),
        body: String(data.textBody || data.subject || ''),
        name: String(data.senderName || 'KM Personalizados')
      };
      if (data.htmlBody) {
        mailOptions.htmlBody = String(data.htmlBody);
      }
      if (data.replyTo) {
        mailOptions.replyTo = String(data.replyTo).trim();
      }
      MailApp.sendEmail(mailOptions);
      var quotaLeft = null;
      try {
        quotaLeft = MailApp.getRemainingDailyQuota();
      } catch (qErr) {}
      return jsonResponse({
        success: true,
        sentAt: new Date().toISOString(),
        remainingDailyQuota: quotaLeft
      });
    }

    // 3. Baixa Automática no Estoque (Planilha Gastos Fotos imãs -> Aba Estoque)
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Estoque');
    var lastRow = sheet.getLastRow();
    var itemsRange = sheet.getRange('B7:B' + lastRow).getValues();

    for (var i = 0; i < itemsRange.length; i++) {
      var itemName = itemsRange[i][0];
      if (itemName && itemName.toString().trim().toLowerCase() === String(data.item || '').trim().toLowerCase()) {
        var row = i + 7;
        var currentOut = sheet.getRange(row, 6).getValue() || 0;
        sheet.getRange(row, 6).setValue(Number(currentOut) + Number(data.quantity));
        return jsonResponse({ success: true, updatedRow: row });
      }
    }

    return jsonResponse({ success: false, error: 'Item não encontrado' });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

function autorizarEmail() {
  Logger.log('Cota diária restante: ' + MailApp.getRemainingDailyQuota());
}
