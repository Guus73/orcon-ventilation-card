"""Run from the root with Playwright and Chromium installed."""
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=browser.new_page(viewport={"width":528,"height":540})
    errors=[]
    p.on('pageerror',lambda e: errors.append(e))
    p.add_script_tag(path="dist/orcon-ventilation-card.js",type="module")
    p.wait_for_function("customElements.get('orcon-ventilation-card') !== undefined")
    p.evaluate("""()=>{
      window.el=document.createElement('orcon-ventilation-card');
      document.body.append(el);
      window.values={indoor_humidity:47,outdoor_humidity:61,indoor_temperature:22,outdoor_temperature:5,supply_temperature:19,exhaust_temperature:8,supply_flow:180,exhaust_flow:150,bypass_position:'off',fan_info:'Auto',supply_fan_speed:52,exhaust_fan_speed:45,filter_remaining:78};
      window.run=(extra={},lang='nl')=>{
        const states={...extra};
        for(const [k,v] of Object.entries(values)){
          const id=(k==='bypass_position'?'binary_sensor':'sensor')+'.fan_12_345678_'+k;
          const unit=k.endsWith('temperature')?'°C':k.endsWith('flow')?'m³/h':typeof v==='number'?'%':'';
          states[id]={state:String(v),attributes:{unit_of_measurement:unit}};
        }
        el.hass={states,language:lang};
      };
      el.setConfig({});run();
    }""")
    for dark in [True,False]:
        p.evaluate("d=>el.hass={...el.h,themes:{darkMode:d}}",dark)
        assert p.locator('ha-card').evaluate("e=>getComputedStyle(e).backgroundColor")=="rgba(0, 0, 0, 0)"
        assert abs(float(p.locator('#supply path').first.evaluate("e=>parseFloat(getComputedStyle(e).animationDuration)"))-100/270)<0.0001
        p.wait_for_function("el.img.naturalWidth===1024 && !el.img.hidden")
        assert p.evaluate("el.img.src.startsWith('data:image/png;base64,')")
    assert p.evaluate("el.c.entities.supply_flow")== 'sensor.fan_12_345678_supply_flow'
    assert p.evaluate("el.shadowRoot.querySelectorAll('button:not([hidden])').length")==13
    p.locator("orcon-ventilation-card").screenshot(path="images/preview.png")
    p.evaluate("values.bypass_position='on';run({},'en')")
    assert p.locator('#bypass').is_visible() and not p.locator('#exhaust').is_visible()
    p.wait_for_function("!el.img.hidden")
    p.locator("orcon-ventilation-card").screenshot(path="images/bypass.png")
    assert 'Indoor'  in p.locator('b').first.inner_text()
    p.evaluate("window.extra={'sensor.fan_99_999999_supply_flow':{state:'60',attributes:{}}};run(extra)")
    assert not p.evaluate('!!el.c.entities.supply_flow')
    p.evaluate("""()=>{
      window.editor=el.constructor.getConfigElement();document.body.append(editor);
      editor.hass=el.h;editor.setConfig({});
      editor.addEventListener('config-changed',ev=>el.setConfig(ev.detail.config));
    }""")
    p.locator('select').first.select_option('99_999999')
    assert p.evaluate('el.c.entities.supply_flow')=='sensor.fan_99_999999_supply_flow'
    assert not p.evaluate('!!el.c.entities.exhaust_flow')
    p.evaluate("el.setConfig({entities:{supply_flow:'sensor.fan_12_345678_supply_flow'}});values.supply_flow=0;run(extra)")
    assert not p.locator('#supply').is_visible()
    assert not errors, errors
    print('OK')
