import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { MenuApi } from './menu-api';

describe('MenuApi', () => {
  let service: MenuApi;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MenuApi);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('requests platos and categorias from their respective endpoints', () => {
    service.platos().subscribe();
    service.categorias().subscribe();

    httpTesting.expectOne('http://localhost:5007/platos').flush([]);
    httpTesting.expectOne('http://localhost:5007/categorias').flush([]);
  });
});
